// src/core/SpeakflowTranslator.js
import { MicrosoftProvider, GoogleProvider, CustomProvider } from './APIProviders.js';
import { ContextManager } from './ContextManager.js';

/**
 * Main Speakflow Translator Class
 * Handles context-aware, real-time translation with multiple provider support
 */
export class SpeakflowTranslator {
    constructor(config = {}) {
        this.config = {
            provider: config.provider || 'microsoft',
            apiKey: config.apiKey,
            region: config.region,
            enableContext: config.enableContext !== false, // Default: true
            maxRetries: config.maxRetries || 3,
            timeout: config.timeout || 10000,
            fallbackProvider: config.fallbackProvider || null,
            ...config
        };

        // Initialize context manager
        this.contextManager = new ContextManager({
            maxContextLength: config.maxContextLength || 3,
            separator: config.separator || '<turn_sep>'
        });

        // Initialize API providers
        this.providers = new Map();
        this.currentProvider = null;
        
        this.initializeProviders();
        
        // Statistics tracking
        this.stats = {
            totalTranslations: 0,
            successfulTranslations: 0,
            failedTranslations: 0,
            averageResponseTime: 0,
            contextAwareTranslations: 0
        };
    }

    /**
     * Initialize available API providers
     */
    initializeProviders() {
        // Microsoft Translator
        if (this.config.apiKey && this.config.provider === 'microsoft') {
            this.providers.set('microsoft', new MicrosoftProvider({
                apiKey: this.config.apiKey,
                region: this.config.region
            }));
        }

        // Google Translate
        if (this.config.googleApiKey) {
            this.providers.set('google', new GoogleProvider({
                apiKey: this.config.googleApiKey
            }));
        }

        // Custom Model (for later)
        if (this.config.customModelEndpoint) {
            this.providers.set('custom', new CustomProvider({
                endpoint: this.config.customModelEndpoint,
                apiKey: this.config.customModelApiKey,
                modelName: this.config.customModelName
            }));
        }

        // Set current provider
        this.currentProvider = this.providers.get(this.config.provider);
        
        if (!this.currentProvider) {
            throw new Error(`Provider '${this.config.provider}' is not available. Check your API keys.`);
        }
    }

    /**
     * Main translation method with context awareness
     */
    async translate(text, targetLang, options = {}) {
        const startTime = Date.now();
        
        try {
            // Validate inputs
            this.validateInputs(text, targetLang);

            const {
                conversationId = null,
                sourceLang = 'auto',
                speaker = 'user',
                enableContext = this.config.enableContext,
                metadata = {}
            } = options;

            // Get conversation context if enabled
            let context = null;
            let contextText = '';
            
            if (enableContext && conversationId) {
                context = this.contextManager.getContext(conversationId, text);
                contextText = this.contextManager.validateContextLength(context.contextText);
                
                if (context.turnCount > 0) {
                    this.stats.contextAwareTranslations++;
                }
            }

            // Perform translation
            let result;
            if (this.currentProvider.constructor.name === 'CustomProvider' && contextText) {
                // Use context for custom model
                result = await this.currentProvider.translate(text, targetLang, sourceLang, contextText);
            } else {
                // Standard translation for other providers
                result = await this.currentProvider.translate(text, targetLang, sourceLang);
            }

            // Add current turn to context manager
            if (conversationId) {
                this.contextManager.addTurn(conversationId, text, speaker, {
                    translatedText: result.translatedText,
                    targetLanguage: targetLang,
                    sourceLanguage: result.detectedLanguage,
                    ...metadata
                });
            }

            // Update statistics
            const responseTime = Date.now() - startTime;
            this.updateStats(responseTime, true);

            // Return enhanced result
            return {
                originalText: text,
                translatedText: result.translatedText,
                sourceLanguage: result.detectedLanguage,
                targetLanguage: targetLang,
                confidence: result.confidence,
                provider: result.provider,
                responseTime,
                contextUsed: !!contextText,
                conversationId,
                metadata: {
                    contextLength: context?.turnCount || 0,
                    previousTurns: context?.previousTurns?.length || 0,
                    ...result.metadata
                }
            };

        } catch (error) {
            const responseTime = Date.now() - startTime;
            this.updateStats(responseTime, false);
            
            // Try fallback provider if available
            if (this.config.fallbackProvider && this.providers.has(this.config.fallbackProvider)) {
                return this.translateWithFallback(text, targetLang, options, error);
            }
            
            throw new Error(`Translation failed: ${error.message}`);
        }
    }

    /**
     * Fallback translation method
     */
    async translateWithFallback(text, targetLang, options, originalError) {
        try {
            const fallbackProvider = this.providers.get(this.config.fallbackProvider);
            const result = await fallbackProvider.translate(text, targetLang, options.sourceLang);
            
            return {
                originalText: text,
                translatedText: result.translatedText,
                sourceLanguage: result.detectedLanguage,
                targetLanguage: targetLang,
                confidence: result.confidence,
                provider: result.provider + ' (fallback)',
                contextUsed: false,
                fallbackUsed: true,
                originalError: originalError.message
            };
        } catch (fallbackError) {
            throw new Error(`Both primary and fallback translation failed. Primary: ${originalError.message}, Fallback: ${fallbackError.message}`);
        }
    }

    /**
     * Translate multiple texts in batch
     */
    async translateBatch(texts, targetLang, options = {}) {
        const results = [];
        const { conversationId = null } = options;
        
        for (let i = 0; i < texts.length; i++) {
            try {
                const result = await this.translate(texts[i], targetLang, {
                    ...options,
                    conversationId: conversationId ? `${conversationId}_${i}` : null
                });
                results.push(result);
            } catch (error) {
                results.push({
                    originalText: texts[i],
                    error: error.message,
                    success: false
                });
            }
        }
        
        return results;
    }

    /**
     * Get supported languages for current provider
     */
    async getSupportedLanguages() {
        // This would need to be implemented per provider
        // For now, return common languages
        return {
            microsoft: ['en', 'hi', 'gu', 'es', 'fr', 'de', 'ja', 'ko', 'zh'],
            google: ['en', 'hi', 'gu', 'es', 'fr', 'de', 'ja', 'ko', 'zh'],
            custom: ['en', 'hi', 'gu'] // Your trained model languages
        };
    }

    /**
     * Switch API provider
     */
    switchProvider(providerName) {
        if (!this.providers.has(providerName)) {
            throw new Error(`Provider '${providerName}' is not available`);
        }
        
        this.currentProvider = this.providers.get(providerName);
        this.config.provider = providerName;
        
        return true;
    }

    /**
     * Get conversation history
     */
    getConversationHistory(conversationId) {
        return this.contextManager.exportConversation(conversationId);
    }

    /**
     * Clear conversation context
     */
    clearConversation(conversationId) {
        return this.contextManager.clearConversation(conversationId);
    }

    /**
     * Get translation statistics
     */
    getStats() {
        return {
            ...this.stats,
            activeConversations: this.contextManager.getStats(),
            currentProvider: this.config.provider,
            availableProviders: Array.from(this.providers.keys())
        };
    }

    /**
     * Validate translation inputs
     */
    validateInputs(text, targetLang) {
        if (!text || typeof text !== 'string' || text.trim().length === 0) {
            throw new Error('Text to translate is required and must be a non-empty string');
        }
        
        if (!targetLang || typeof targetLang !== 'string') {
            throw new Error('Target language is required and must be a string');
        }
        
        if (text.length > 5000) { // Most APIs have text length limits
            throw new Error('Text too long. Maximum 5000 characters allowed.');
        }
    }

    /**
     * Update translation statistics
     */
    updateStats(responseTime, success) {
        this.stats.totalTranslations++;
        
        if (success) {
            this.stats.successfulTranslations++;
        } else {
            this.stats.failedTranslations++;
        }
        
        // Update average response time
        this.stats.averageResponseTime = 
            (this.stats.averageResponseTime * (this.stats.totalTranslations - 1) + responseTime) 
            / this.stats.totalTranslations;
    }

    /**
     * Cleanup old conversations
     */
    cleanup() {
        this.contextManager.cleanup();
    }
}