// src/core/ContextManager.js

/**
 * Manages conversation context for context-aware translation
 */
export class ContextManager {
    constructor(config = {}) {
        this.conversations = new Map(); // Store conversation histories
        this.maxContextLength = config.maxContextLength || 3; // Max previous turns to remember
        this.maxTokens = config.maxTokens || 512; // Max tokens per context
        this.separator = config.separator || '<turn_sep>';
    }

    /**
     * Add a new turn to conversation history
     */
    addTurn(conversationId, text, speaker = 'user', metadata = {}) {
        if (!this.conversations.has(conversationId)) {
            this.conversations.set(conversationId, {
                turns: [],
                createdAt: new Date(),
                lastUpdated: new Date()
            });
        }

        const conversation = this.conversations.get(conversationId);
        const turn = {
            id: this.generateTurnId(),
            text: text.trim(),
            speaker,
            timestamp: new Date(),
            metadata
        };

        conversation.turns.push(turn);
        conversation.lastUpdated = new Date();

        // Keep only recent turns to prevent memory bloat
        if (conversation.turns.length > this.maxContextLength * 2) {
            conversation.turns = conversation.turns.slice(-this.maxContextLength * 2);
        }

        return turn.id;
    }

    /**
     * Get context for current turn (previous N turns formatted for translation)
     */
    getContext(conversationId, currentTurn = '') {
        if (!this.conversations.has(conversationId)) {
            return {
                contextText: '',
                previousTurns: [],
                turnCount: 0
            };
        }

        const conversation = this.conversations.get(conversationId);
        const recentTurns = conversation.turns.slice(-this.maxContextLength);
        
        // Build context string with separators
        const contextParts = recentTurns.map(turn => turn.text);
        const contextText = contextParts.length > 0 
            ? contextParts.join(` ${this.separator} `)
            : '';

        return {
            contextText,
            previousTurns: recentTurns,
            turnCount: recentTurns.length,
            fullContextText: contextText + (currentTurn ? ` ${this.separator} ${currentTurn}` : '')
        };
    }

    /**
     * Clear conversation history
     */
    clearConversation(conversationId) {
        return this.conversations.delete(conversationId);
    }

    /**
     * Get all active conversations
     */
    getActiveConversations() {
        return Array.from(this.conversations.keys());
    }

    /**
     * Clean up old conversations (older than specified time)
     */
    cleanup(maxAgeHours = 24) {
        const cutoffTime = new Date(Date.now() - (maxAgeHours * 60 * 60 * 1000));
        
        for (const [conversationId, conversation] of this.conversations.entries()) {
            if (conversation.lastUpdated < cutoffTime) {
                this.conversations.delete(conversationId);
            }
        }
    }

    /**
     * Get conversation statistics
     */
    getStats(conversationId = null) {
        if (conversationId && this.conversations.has(conversationId)) {
            const conversation = this.conversations.get(conversationId);
            return {
                conversationId,
                turnCount: conversation.turns.length,
                createdAt: conversation.createdAt,
                lastUpdated: conversation.lastUpdated,
                duration: conversation.lastUpdated - conversation.createdAt
            };
        }

        // Global stats
        const allConversations = Array.from(this.conversations.values());
        return {
            totalConversations: this.conversations.size,
            totalTurns: allConversations.reduce((sum, conv) => sum + conv.turns.length, 0),
            averageTurnsPerConversation: allConversations.length > 0 
                ? allConversations.reduce((sum, conv) => sum + conv.turns.length, 0) / allConversations.length 
                : 0
        };
    }

    /**
     * Export conversation data (for training dataset)
     */
    exportConversation(conversationId) {
        if (!this.conversations.has(conversationId)) {
            return null;
        }

        const conversation = this.conversations.get(conversationId);
        return {
            conversationId,
            turns: conversation.turns.map((turn, index) => ({
                turnNumber: index + 1,
                speaker: turn.speaker,
                text: turn.text,
                timestamp: turn.timestamp,
                metadata: turn.metadata
            })),
            createdAt: conversation.createdAt,
            lastUpdated: conversation.lastUpdated
        };
    }

    /**
     * Import conversation data
     */
    importConversation(conversationData) {
        const { conversationId, turns, createdAt, lastUpdated } = conversationData;
        
        this.conversations.set(conversationId, {
            turns: turns.map(turn => ({
                id: this.generateTurnId(),
                text: turn.text,
                speaker: turn.speaker,
                timestamp: new Date(turn.timestamp),
                metadata: turn.metadata || {}
            })),
            createdAt: new Date(createdAt),
            lastUpdated: new Date(lastUpdated)
        });

        return conversationId;
    }

    /**
     * Generate unique turn ID
     */
    generateTurnId() {
        return `turn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Validate context length for API limits
     */
    validateContextLength(contextText) {
        // Simple token estimation (rough approximation)
        const estimatedTokens = contextText.split(/\s+/).length * 1.3;
        
        if (estimatedTokens > this.maxTokens) {
            // Truncate context if too long
            const words = contextText.split(/\s+/);
            const maxWords = Math.floor(this.maxTokens / 1.3);
            return words.slice(-maxWords).join(' ');
        }

        return contextText;
    }
}