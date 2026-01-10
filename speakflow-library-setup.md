# Speakflow Translation Library - Development Setup

## 1. VS Code Environment Setup

### Install Required Extensions:
1. **JavaScript (ES6) code snippets** - For JS syntax highlighting
2. **Prettier - Code formatter** - For code formatting
3. **ESLint** - For code linting
4. **Thunder Client** - For API testing (alternative to Postman)
5. **Live Server** - For testing HTML demos

### Create Project Structure:
```
speakflow-translator/
├── src/
│   ├── core/
│   │   ├── SpeakflowTranslator.js
│   │   ├── ContextManager.js
│   │   └── APIProviders.js
│   ├── utils/
│   │   ├── validation.js
│   │   └── helpers.js
│   └── index.js
├── test/
│   ├── test.html
│   └── test.js
├── examples/
│   ├── basic-usage.html
│   └── chat-demo.html
├── package.json
├── README.md
└── .env.example
```

## 2. Initialize Node.js Project

### Terminal Commands:
```bash
# Create project directory
mkdir speakflow-translator
cd speakflow-translator

# Initialize npm project
npm init -y

# Install dependencies
npm install axios dotenv

# Install dev dependencies
npm install --save-dev eslint prettier
```

## 3. Configure package.json

Update your package.json:
```json
{
  "name": "speakflow-translator",
  "version": "1.0.0",
  "description": "Context-aware multilingual translation library for e-commerce",
  "main": "src/index.js",
  "type": "module",
  "scripts": {
    "test": "node test/test.js",
    "dev": "node examples/basic-test.js",
    "build": "echo 'Building library...' && node scripts/build.js"
  },
  "keywords": ["translation", "multilingual", "ecommerce", "context-aware", "hindi"],
  "author": "Your Name",
  "license": "MIT"
}
```

## 4. Environment Variables Setup

Create `.env` file:
```env
# Microsoft Translator API
MICROSOFT_TRANSLATOR_KEY=your_microsoft_key_here
MICROSOFT_TRANSLATOR_REGION=eastus

# Google Translate API (optional)
GOOGLE_TRANSLATE_KEY=your_google_key_here

# Custom Model Endpoint (for later)
CUSTOM_MODEL_ENDPOINT=https://your-huggingface-endpoint.com
```

Create `.env.example`:
```env
# Copy this file to .env and add your API keys
MICROSOFT_TRANSLATOR_KEY=
MICROSOFT_TRANSLATOR_REGION=
GOOGLE_TRANSLATE_KEY=
CUSTOM_MODEL_ENDPOINT=
```

## 5. VS Code Settings

Create `.vscode/settings.json`:
```json
{
    "editor.formatOnSave": true,
    "editor.defaultFormatter": "esbenp.prettier-vscode",
    "editor.codeActionsOnSave": {
        "source.fixAll.eslint": true
    },
    "emmet.includeLanguages": {
        "javascript": "javascriptreact"
    }
}
```

## 6. ESLint Configuration

Create `.eslintrc.json`:
```json
{
    "env": {
        "browser": true,
        "es2021": true,
        "node": true
    },
    "extends": ["eslint:recommended"],
    "parserOptions": {
        "ecmaVersion": "latest",
        "sourceType": "module"
    },
    "rules": {
        "indent": ["error", 4],
        "quotes": ["error", "single"],
        "semi": ["error", "always"]
    }
}
```

## 7. Get Microsoft Translator API Key

1. Go to [Azure Portal](https://portal.azure.com/)
2. Create free account (gets $200 credit + 2M chars/month free)
3. Search "Translator" → Create new Translator resource
4. Choose "Free F0" pricing tier
5. Copy the Key and Region from "Keys and Endpoint" section

## Next Steps:
1. Run the setup commands above
2. Add your API keys to `.env` file  
3. Test the basic library structure
4. Start coding the core translation functionality