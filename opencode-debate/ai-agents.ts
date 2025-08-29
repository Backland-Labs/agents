#!/usr/bin/env bun

import { createOpencodeClient } from "@opencode-ai/sdk";
import { readFileSync } from "fs";
import { join } from "path";

interface TranscriptEntry {
  agent: "planning" | "debate";
  response: string;
}

interface DynamicTextReplacements {
  [key: string]: string;
}

// Create client instance following opencode docs
const client = createOpencodeClient({
  baseUrl: "http://localhost:4096",
});

class PlanningAgent {
  private basePrompt: string;

  constructor() {
    this.basePrompt = readFileSync(join(process.cwd(), "planning-prompt.txt"), "utf-8");
  }

  generatePrompt(replacements: DynamicTextReplacements, transcript: TranscriptEntry[] = []): string {
    let prompt = this.basePrompt;
    
    // Handle transcript replacement
    const transcriptText = transcript.length > 0 
      ? transcript.map(entry => `${entry.agent.toUpperCase()}: ${entry.response}`).join('\n\n')
      : '';
    
    // Replace transcript placeholder
    prompt = prompt.replace(/{{transcript}}/g, transcriptText);
    
    // Replace other dynamic text placeholders
    Object.entries(replacements).forEach(([key, value]) => {
      prompt = prompt.replace(new RegExp(`{{${key}}}`, 'g'), value);
    });

    return prompt;
  }

  async execute(sessionId: string, replacements: DynamicTextReplacements, transcript: TranscriptEntry[] = []): Promise<string> {
    const prompt = this.generatePrompt(replacements, transcript);
    
    console.log("DEBUG: Planning agent executing with sessionId:", sessionId);
    
    const message = await client.session.chat({
      path: { id: sessionId },
      body: {
        providerID: "anthropic", 
        modelID: "claude-3-5-sonnet-20241022",
        parts: [{ type: "text", text: prompt }],
      }
    });
    // Extract text from the response using the correct API structure
    if (message.data?.parts) {
      const textParts = message.data.parts
        .filter((part: any) => part.type === "text")
        .map((part: any) => part.text)
        .join("");
      return textParts;
    }
    
    return "";
  }
}

class DebateAgent {
  private basePrompt: string;

  constructor() {
    this.basePrompt = readFileSync(join(process.cwd(), "debate-prompt.txt"), "utf-8");
  }

  generatePrompt(replacements: DynamicTextReplacements, transcript: TranscriptEntry[] = []): string {
    let prompt = this.basePrompt;
    
    // Handle transcript replacement
    const transcriptText = transcript.length > 0 
      ? transcript.map(entry => `${entry.agent.toUpperCase()}: ${entry.response}`).join('\n\n')
      : '';
    
    // Replace transcript placeholder
    prompt = prompt.replace(/{{transcript}}/g, transcriptText);
    
    // Replace other dynamic text placeholders
    Object.entries(replacements).forEach(([key, value]) => {
      prompt = prompt.replace(new RegExp(`{{${key}}}`, 'g'), value);
    });

    return prompt;
  }

  async execute(sessionId: string, replacements: DynamicTextReplacements, transcript: TranscriptEntry[] = []): Promise<string> {
    const prompt = this.generatePrompt(replacements, transcript);
    
    const message = await client.session.chat({
      path: { id: sessionId },
      body: {
        providerID: "anthropic",
        modelID: "claude-3-5-sonnet-20241022",
        parts: [{ type: "text", text: prompt }],
      }
    });

    // Extract text from the response using the correct API structure
    if (message.data?.parts) {
      const textParts = message.data.parts
        .filter((part: any) => part.type === "text")
        .map((part: any) => part.text)
        .join("");
      return textParts;
    }
    
    return "";
  }
}

class AgentOrchestrator {
  private planningAgent: PlanningAgent;
  private debateAgent: DebateAgent;
  private transcript: TranscriptEntry[];
  private sessionId?: string;

  constructor() {
    this.planningAgent = new PlanningAgent();
    this.debateAgent = new DebateAgent();
    this.transcript = [];
  }

  async createSession(title: string = "Planning & Debate Session"): Promise<string> {
    const session = await client.session.create({ 
      body: { title } 
    });
    
    // Extract session ID from the response structure
    this.sessionId = session.data?.id;
    return this.sessionId!;
  }

  async runPlanningAgent(replacements: DynamicTextReplacements): Promise<string> {
    if (!this.sessionId) {
      throw new Error("Session not created. Call createSession() first.");
    }

    const response = await this.planningAgent.execute(this.sessionId, replacements, this.transcript);
    
    this.transcript.push({
      agent: "planning",
      response: response
    });

    return response;
  }

  async runDebateAgent(replacements: DynamicTextReplacements): Promise<string> {
    if (!this.sessionId) {
      throw new Error("Session not created. Call createSession() first.");
    }

    const response = await this.debateAgent.execute(this.sessionId, replacements, this.transcript);
    
    this.transcript.push({
      agent: "debate",
      response: response
    });

    return response;
  }

  getTranscript(): TranscriptEntry[] {
    return [...this.transcript];
  }

  clearTranscript(): void {
    this.transcript = [];
  }

  async runFullConversation(
    planningReplacements: DynamicTextReplacements,
    debateReplacements: DynamicTextReplacements,
    sessionTitle?: string
  ): Promise<TranscriptEntry[]> {
    // Create session
    await this.createSession(sessionTitle);

    // Run planning agent first
    await this.runPlanningAgent(planningReplacements);

    // Run debate agent
    await this.runDebateAgent(debateReplacements);

    return this.getTranscript();
  }

  private checkForConclusion(response: string): boolean {
    const conclusionKeywords = [
      'i agree with',
      'we have reached agreement',
      'conclusion:',
      'final plan:',
      'agreed upon plan',
      'consensus reached',
      'final decision',
      'we conclude that',
      'the final approach'
    ];
    
    const lowerResponse = response.toLowerCase();
    return conclusionKeywords.some(keyword => lowerResponse.includes(keyword));
  }

  async runDebateLoop(
    planningReplacements: DynamicTextReplacements,
    debateReplacements: DynamicTextReplacements,
    sessionTitle?: string
  ): Promise<{ transcript: TranscriptEntry[], concluded: boolean, finalPlan?: string }> {
    const maxRounds = 7;
    // Create session
    await this.createSession(sessionTitle);

    // Initial planning phase
    const initialPlan = await this.planningAgent.execute(this.sessionId!, planningReplacements, this.transcript);
    
    this.transcript.push({
      agent: 'planning',
      response: initialPlan
    });
    
    let concluded = false;
    let rounds = 0;
    let currentSpeaker: 'planning' | 'debate' = 'debate';
    
    while (!concluded && rounds < maxRounds) {
      rounds++;
      
      let response: string;
      
      if (currentSpeaker === 'debate') {
        // Debate agent responds to planning or previous debate
        response = await this.debateAgent.execute(
          this.sessionId!, 
          debateReplacements, 
          this.transcript
        );
        
        this.transcript.push({
          agent: 'debate',
          response: response
        });
        
        currentSpeaker = 'planning';
      } else {
        // Planning agent responds to debate feedback
        response = await this.planningAgent.execute(
          this.sessionId!, 
          planningReplacements, 
          this.transcript
        );
        
        this.transcript.push({
          agent: 'planning',
          response: response
        });
        
        currentSpeaker = 'debate';
      }
      
      // Check if agents have reached conclusion
      concluded = this.checkForConclusion(response);
      
      if (concluded) {
        // Extract final plan from the concluding response
        const finalPlan = response;
        return { 
          transcript: this.getTranscript(), 
          concluded: true, 
          finalPlan 
        };
      }
    }
    
    // If we exit due to max rounds, try to force a conclusion
    if (rounds >= maxRounds) {
      const forceConclusion = await this.forceConclusionRound(planningReplacements);
      return { 
        transcript: this.getTranscript(), 
        concluded: true, 
        finalPlan: forceConclusion 
      };
    }
    
    return { 
      transcript: this.getTranscript(), 
      concluded: false 
    };
  }

  private async forceConclusionRound(planningReplacements: DynamicTextReplacements): Promise<string> {
    // Force planning agent to synthesize a final conclusion
    const conclusionReplacements = {
      ...planningReplacements,
      user_input: `${planningReplacements.user_input} - PROVIDE FINAL SYNTHESIZED PLAN based on all debate points discussed`
    };
    
    const finalResponse = await this.planningAgent.execute(
      this.sessionId!, 
      conclusionReplacements, 
      this.transcript
    );
    
    this.transcript.push({
      agent: 'planning',
      response: finalResponse
    });
    
    return finalResponse;
  }
}

// Main execution function for CLI usage
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.error("Usage: bun ai-agents.ts <text-input>");
    console.error("Example: bun ai-agents.ts 'Launch a new mobile app for fitness tracking'");
    process.exit(1);
  }
  
  const userInput = args.join(" ");
  
  try {
    console.log("🚀 Starting AI Agent Debate...");
    console.log(`📝 Input: ${userInput}`);
    console.log("=" .repeat(50));
    
    const orchestrator = new AgentOrchestrator();
    
    // Run the debate loop with user input
    const result = await orchestrator.runDebateLoop(
      {
        user_input: userInput
      },
      {
        user_input: userInput
      },
      `Debate: ${userInput.substring(0, 50)}...`
    );
    
    console.log("\n" + "=".repeat(50));
    console.log(`✅ Debate ${result.concluded ? 'concluded successfully' : 'reached maximum rounds'}`);
    console.log(`🔄 Total exchanges: ${result.transcript.length}`);
    
    if (result.finalPlan) {
      console.log("\n📋 FINAL PLAN:");
      console.log("=".repeat(50));
      console.log(result.finalPlan);
    }
    
    console.log("\n📜 FULL TRANSCRIPT:");
    console.log("=".repeat(50));
    result.transcript.forEach((entry, index) => {
      console.log(`\n${index + 1}. ${entry.agent.toUpperCase()} AGENT:`);
      console.log("-".repeat(30));
      console.log(entry.response);
    });
    
  } catch (error) {
    console.error("❌ Error running AI agents:", error);
    process.exit(1);
  }
}

// Run main function if this file is executed directly
if (import.meta.main) {
  main();
}

export { AgentOrchestrator, PlanningAgent, DebateAgent, TranscriptEntry, DynamicTextReplacements };