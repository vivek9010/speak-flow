import { SpeakflowTranslator } from "./index.js"; // adjust path as needed
import readline from "node:readline";

const GOOGLE_API_KEY = "AIzaSyAc3AKaMjUqPizGCAhnyJaKB9mANr2Mlp4"; // Replace with your actual Google API key

// Simple test script to demonstrate SpeakflowTranslator usage with context management
// This script translates user input from English to Hindi, maintaining context across turns

async function run() {
  const translator = new SpeakflowTranslator({
    provider: "google",
    googleApiKey: GOOGLE_API_KEY,
    enableContext: true, // Enable context awareness
  });

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const conversationId = "test_conversation_1"; // fixed conversation ID for context tracking

  console.log("Enter text to translate to Hindi. Type 'stop' to end.");

  function ask() {
    rl.question("> ", async (input) => {
      if (input.trim().toLowerCase() === "stop") {
        console.log("Conversation ended.");
        rl.close();
        return;
      }
      try {
        const result = await translator.translate(input, "hi", {
          conversationId,
          speaker: "user",
        });
        console.log("EN:", input);
        console.log("Hi:", result.translatedText);

        const history = translator.getConversationHistory(conversationId);
        if (history && history.turns && history.turns.length > 1) {
          console.log("Context used for this translation:");
          history.turns.slice(0, -1).forEach((turn, idx) => {
            console.log(`Turn ${idx + 1} [${turn.speaker}]: ${turn.text}`);
          });
        }
      } catch (error) {
        console.error("Translation failed:", error.message);
      }
      ask(); 
    });
  }

  ask();
}

run().catch(console.error);
