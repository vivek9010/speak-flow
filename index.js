// src/index.js
// Main entry point for the Speakflow Translation Library

import { SpeakflowTranslator } from "./SpeakflowTranslator.js";
import { ContextManager } from "./ContextManager.js";
import {
  MicrosoftProvider,
  GoogleProvider,
  CustomProvider,
} from "./APIProviders.js";

// Main library export
export { SpeakflowTranslator as default, SpeakflowTranslator };

// Export individual components for advanced usage
export { ContextManager, MicrosoftProvider, GoogleProvider, CustomProvider };

// Export utility functions
export const createTranslator = (config) => new SpeakflowTranslator(config);

export const createQuickTranslator = (
  apiKey,
  provider = "microsoft",
  region = "eastus"
) => {
  return new SpeakflowTranslator({
    provider,
    apiKey,
    region,
    enableContext: true,
  });
};

// Language code constants
export const LANGUAGES = {
  ENGLISH: "en",
  HINDI: "hi",
  GUJARATI: "gu",
  SPANISH: "es",
  FRENCH: "fr",
  GERMAN: "de",
  JAPANESE: "ja",
  KOREAN: "ko",
  CHINESE: "zh",
};

// Provider constants
export const PROVIDERS = {
  MICROSOFT: "microsoft",
  GOOGLE: "google",
  CUSTOM: "custom",
};

// Version info
export const VERSION = "1.0.0";

// Library info
export const LIBRARY_INFO = {
  name: "Speakflow Translator",
  version: VERSION,
  description: "Context-aware multilingual translation library for e-commerce",
  author: "Dhruv Shah",
  repository: "https://github.com/Dhruvshah0506/speakflow-translator",
};
