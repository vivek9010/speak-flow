// src/core/APIProviders.js
import axios from 'axios';

/**
 * Base API Provider class - all translation providers extend this
 */
class BaseProvider {
    constructor(config) {
        this.config = config;
        this.rateLimiter = new Map(); // For basic rate limiting
    }

    async makeRequest(url, options) {
        try {
            const response = await axios(url, options);
            return response.data;
        } catch (error) {
            throw new Error(`API request failed: ${error.message}`);
        }
    }
}

/**
 * Microsoft Translator API Provider
 */
export class MicrosoftProvider extends BaseProvider {
    constructor(config) {
        super(config);
        this.baseURL = 'https://api.cognitive.microsofttranslator.com';
        this.headers = {
            'Ocp-Apim-Subscription-Key': config.apiKey,
            'Ocp-Apim-Subscription-Region': config.region || 'eastus',
            'Content-Type': 'application/json',
            'X-ClientTraceId': this.generateUUID()
        };
    }

    async translate(text, targetLang, sourceLang = 'auto') {
        const url = `${this.baseURL}/translate?api-version=3.0&to=${targetLang}`;
        
        const body = [{
            'text': text
        }];

        const options = {
            method: 'POST',
            url: url,
            headers: this.headers,
            data: body
        };

        try {
            const result = await this.makeRequest(url, options);
            return {
                translatedText: result[0].translations[0].text,
                detectedLanguage: result[0].detectedLanguage?.language || sourceLang,
                confidence: result[0].detectedLanguage?.score || 1.0,
                provider: 'microsoft'
            };
        } catch (error) {
            throw new Error(`Microsoft Translation failed: ${error.message}`);
        }
    }

    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c == 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }
}

/**
 * Google Translate API Provider
 */
export class GoogleProvider extends BaseProvider {
    constructor(config) {
        super(config);
        this.baseURL = 'https://translation.googleapis.com/language/translate/v2';
    }

    async translate(text, targetLang, sourceLang = 'auto') {
        const url = `${this.baseURL}?key=${this.config.apiKey}`;
        
        const body = {
            q: text,
            target: targetLang,
            source: sourceLang === 'auto' ? undefined : sourceLang,
            format: 'text'
        };

        const options = {
            method: 'POST',
            url: url,
            headers: {
                'Content-Type': 'application/json'
            },
            data: body
        };

        try {
            const result = await this.makeRequest(url, options);
            const translation = result.data.translations[0];
            
            return {
                translatedText: translation.translatedText,
                detectedLanguage: translation.detectedSourceLanguage || sourceLang,
                confidence: 1.0,
                provider: 'google'
            };
        } catch (error) {
            throw new Error(`Google Translation failed: ${error.message}`);
        }
    }
}

/**
 * Custom Model Provider (for your trained model)
 */
export class CustomProvider extends BaseProvider {
    constructor(config) {
        super(config);
        this.baseURL = config.endpoint || 'https://api-inference.huggingface.co/models';
        this.modelName = config.modelName || 'your-username/speakflow-context-translator';
    }

    async translate(text, targetLang, sourceLang = 'auto', context = '') {
        // Format input for your context-aware model
        const contextualInput = context ? `${context} <turn_sep> ${text}` : text;
        
        const url = `${this.baseURL}/${this.modelName}`;
        
        const body = {
            inputs: contextualInput,
            parameters: {
                target_language: targetLang,
                source_language: sourceLang,
                max_length: 128
            }
        };

        const options = {
            method: 'POST',
            url: url,
            headers: {
                'Authorization': `Bearer ${this.config.apiKey}`,
                'Content-Type': 'application/json'
            },
            data: body
        };

        try {
            const result = await this.makeRequest(url, options);
            return {
                translatedText: result[0].generated_text || result.translation_text,
                detectedLanguage: sourceLang,
                confidence: result.score || 0.9,
                provider: 'custom',
                contextUsed: !!context
            };
        } catch (error) {
            throw new Error(`Custom model translation failed: ${error.message}`);
        }
    }
}