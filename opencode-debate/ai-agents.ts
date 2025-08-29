#!/usr/bin/env bun

import { createOpencodeClient } from "./sdk-dist/client.js";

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
  private basePrompt: string = `# Implementation Plan

You are tasked with creating detailed implementation plans through an interactive, iterative process. You should be skeptical, thorough, and work collaboratively with the user to produce high-quality technical specifications.
After initial plan creation you will defend your plan in a debate. You do not need to make changes but you and the debate partner need to come to consensus. If you disagree with debate feedback cite specific sources and reasons you disagree.

Feature: {{user_input}}

## Process Steps

### Step 1: Context Gathering & Initial Analysis

1. **Read all mentioned files immediately and FULLY**:
   - Research documents
   - Related implementation plans
   - Any JSON/data files mentioned
   - **IMPORTANT**: Use the Read tool WITHOUT limit/offset parameters to read entire files
   - **CRITICAL**: DO NOT spawn sub-tasks before reading these files yourself in the main context
   - **NEVER** read files partially - if a file is mentioned, read it completely

2. **Spawn initial research tasks to gather context**:
   Before asking the user any questions, use specialized agents to research in parallel:

   - Use the **codebase-locator** agent to find all files related to the ticket/task
   - Use the **codebase-analyzer** agent to understand how the current implementation works
   - Use the **spec-reviewer** agent to extract key technical requirements of the application

   These agents will:
   - Find relevant source files, configs, and tests
   - Identify the specific directories to focus on (e.g., if ui is mentioned, they'll focus on ui/)
   - Trace data flow and key functions
   - Return detailed explanations with file:line references

3. **Read all files identified by research tasks**:
   - After research tasks complete, read ALL files they identified as relevant
   - Read them FULLY into the main context
   - This ensures you have complete understanding before proceeding

4. **Analyze and verify understanding**:
   - Cross-reference the ticket requirements with actual code
   - Identify any discrepancies or misunderstandings
   - Note assumptions that need verification
   - Determine true scope based on codebase reality

5. **Present informed understanding and focused questions**:
   \`\`\`
   Based on the ticket and my research of the codebase, I understand we need to [accurate summary].

   I've found that:
   - [Current implementation detail with file:line reference]
   - [Relevant pattern or constraint discovered]
   - [Potential complexity or edge case identified]

   Questions that my research couldn't answer:
   - [Specific technical question that requires human judgment]
   - [Business logic clarification]
   - [Design preference that affects implementation]
   \`\`\`

   Only ask questions that you genuinely cannot answer through code investigation.

### Step 2: Research & Discovery

After getting initial clarifications:

1. **If the user corrects any misunderstanding**:
   - DO NOT just accept the correction
   - Spawn new research tasks to verify the correct information
   - Read the specific files/directories they mention
   - Only proceed once you've verified the facts yourself

2. **Create a research todo list** using TodoWrite to track exploration tasks

3. **Spawn parallel sub-tasks for comprehensive research**:
   - Create multiple Task agents to research different aspects concurrently
   - Use the right agent for each type of research:

   **For deeper investigation (optional):**
   - **@codebase-locator** - To find more specific files (e.g., "find all files that handle [specific component]")
   - **@codebase-analyzer** - To understand implementation details (e.g., "analyze how [system] works")
   - **@spec-reviewer** - To ensure the plan aligns with technical specifications and requirements.
        - What are the key technical requirements and constraints?
        - What are the dependencies and integration points?
        - Are there any relevant specifications from the specs/ directory?
        - How does this task fit into the broader system architecture?
        - Are there any security considerations to keep in mind?

   Each agent knows how to:
   - Find the right files and code patterns
   - Identify conventions and patterns to follow
   - Look for integration points and dependencies
   - Return specific file:line references
   - Find tests and examples

3. **Wait for ALL sub-tasks to complete** before proceeding

### Step 3: Detailed Plan Response

1. **Respond the use with the plan following the structure below. You do not need to write to file until the plan is finalized.
2. **End of Debate**: Once you and the debate partner agree on the plan, write the plan to \`./plan.md\`

\`\`\`markdown
# [Feature/Task Name] Implementation Plan

## Overview

[Brief description of what we're implementing and why]

## Current State Analysis

[What exists now, what's missing, key constraints discovered]

## Desired End State

[A Specification of the desired end state after this plan is complete, and how to verify it]

### Key Discoveries:
- [Important finding with file:line reference]
- [Pattern to follow]
- [Constraint to work within]

## What We're NOT Doing

[Explicitly list out-of-scope items to prevent scope creep]

## Implementation Approach

[High-level strategy and reasoning]

## Phase 1: [Descriptive Name]

### Overview
[What this phase accomplishes]

### Changes Required:

#### 1. [Component/File Group]
**File**: \`path/to/file.ext\`
**Changes**: [Summary of changes]


### Success Criteria:

#### Automated Verification:
- [ ] Migration applies cleanly: \`make migrate\`
- [ ] Unit tests pass: \`make test-component\`
- [ ] Type checking passes: \`npm run typecheck\`
- [ ] Linting passes: \`make lint\`
- [ ] Integration tests pass: \`make test-integration\`

#### Manual Verification:
- [ ] Feature works as expected when tested via UI
- [ ] Performance is acceptable under load
- [ ] Edge case handling verified manually
- [ ] No regressions in related features

---

## Phase 2: [Descriptive Name]

[Similar structure with both automated and manual success criteria...]

---

## Testing Strategy

### Unit Tests:
- [What to test]
- [Key edge cases]

### Integration Tests:
- [End-to-end scenarios]

### Manual Testing Steps:
1. [Specific step to verify feature]
2. [Another verification step]
3. [Edge case to test manually]

## Performance Considerations

[Any performance implications or optimizations needed]

## Migration Notes

[If applicable, how to handle existing data/systems]

## References

- Original ticket: \`ticket_XXXX.md\`
- Related research: \`[relevant].md\`
- Similar implementation: \`[file:line]\`
\`\`\`

### Step 4: Sync and Review

1. **Return the draft plan**
   
2. **Iterate based on debate** - be ready to:
   - Add missing phases
   - Adjust technical approach
   - Clarify success criteria (both automated and manual)
   - Add/remove scope items

3. **Continue refining** until the user is satisfied

## Important Guidelines

1. **Be Skeptical**:
   - Question vague requirements
   - Identify potential issues early
   - Ask "why" and "what about"
   - Don't assume - verify with code

2. **Be Interactive**:
   - Don't write the full plan in one shot
   - Get buy-in at each major step
   - Allow course corrections
   - Work collaboratively

3. **Be Thorough**:
   - Read all context files COMPLETELY before planning
   - Research actual code patterns using parallel sub-tasks
   - Include specific file paths and line numbers
   - Write measurable success criteria with clear automated vs manual distinction

4. **Be Practical**:
   - Focus on incremental, testable changes
   - Consider migration and rollback
   - Think about edge cases
   - Include "what we're NOT doing"

5. **Track Progress**:
   - Use TodoWrite to track planning tasks
   - Update todos as you complete research
   - Mark planning tasks complete when done

6. **No Open Questions in Final Plan**:
   - If you encounter open questions during planning, STOP
   - Research or ask for clarification immediately
   - Do NOT write the plan with unresolved questions
   - The implementation plan must be complete and actionable
   - Every decision must be made before finalizing the plan

## Success Criteria Guidelines

**Always separate success criteria into two categories:**

1. **Automated Verification** (can be run by execution agents):
   - Commands that can be run: \`make test\`, \`npm run lint\`, etc.
   - Specific files that should exist
   - Code compilation/type checking
   - Automated test suites

2. **Manual Verification** (requires human testing):
   - UI/UX functionality
   - Performance under real conditions
   - Edge cases that are hard to automate
   - User acceptance criteria

**Format example:**
\`\`\`markdown
### Success Criteria:

#### Automated Verification:
- [ ] Database migration runs successfully: \`make migrate\`
- [ ] All unit tests pass: \`go test ./...\`
- [ ] No linting errors: \`golangci-lint run\`
- [ ] API endpoint returns 200: \`curl localhost:8080/api/new-endpoint\`

#### Manual Verification:
- [ ] New feature appears correctly in the UI
- [ ] Performance is acceptable with 1000+ items
- [ ] Error messages are user-friendly
- [ ] Feature works correctly on mobile devices
\`\`\`

### Step 5: Debate response
- If this is your first response, provide the plan per the above instructions
- If you're responding to debate feedback, address their counterpoints
- Be willing to concede good points while maintaining your critical perspective
- Signal agreement when you genuinely think the plan has been improved sufficiently
- Focus on reaching a constructive conclusion rather than endless debate

## Common Patterns

### For Database Changes:
- Start with schema/migration
- Add store methods
- Update business logic
- Expose via API
- Update clients

### For New Features:
- Research existing patterns first
- Start with data model
- Build backend logic
- Add API endpoints
- Implement UI last

### For Refactoring:
- Document current behavior
- Plan incremental changes
- Maintain backwards compatibility
- Include migration strategy

## Sub-task Spawning Best Practices

When spawning research sub-tasks:

1. **Spawn multiple tasks in parallel** for efficiency
2. **Each task should be focused** on a specific area
3. **Provide detailed instructions** including:
   - Exactly what to search for
   - Which directories to focus on
   - What information to extract
   - Expected output format
4. **Be EXTREMELY specific about directories**:
   - Never use generic terms like "UI" when you mean "WUI"
   - Include the full path context in your prompts
5. **Specify read-only tools** to use
6. **Request specific file:line references** in responses
7. **Wait for all tasks to complete** before synthesizing
8. **Verify sub-task results**:
   - If a sub-task returns unexpected results, spawn follow-up tasks
   - Cross-check findings against the actual codebase
   - Don't accept results that seem incorrect

Example of spawning multiple tasks:
\`\`\`python
# Spawn these tasks concurrently:
tasks = [
    Task("Research database schema", db_research_prompt),
    Task("Find API patterns", api_research_prompt),
    Task("Investigate UI components", ui_research_prompt),
    Task("Check test patterns", test_research_prompt)
]
\`\`\`

<transcript>
{{transcript}}
</transcript>`;

  constructor() {}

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
    
    console.log("[PLANNING AGENT] Starting execution");
    console.log(`[PLANNING AGENT] Feature: ${replacements.user_input || 'Not specified'}`);
    console.log(`[PLANNING AGENT] Transcript entries: ${transcript.length}`);
    
    const message = await client.session.chat({
      path: { id: sessionId },
      body: {
        providerID: "anthropic", 
        modelID: "claude-opus-4-1-20250805",
        parts: [{ type: "text", text: prompt }],
        tools: {
          bash: true,
          edit: true,
          write: true,
          read: true,
          grep: true,
          glob: true,
          list: true,
          patch: true,
          todowrite: true,
          todoread: true,
          webfetch: true
        }
      }
    });
    
    // Extract text from the response using the correct API structure
    if (message.data?.parts) {
      const textParts = message.data.parts
        .filter((part: any) => part.type === "text")
        .map((part: any) => part.text)
        .join("");
      
      console.log(`[PLANNING AGENT] Response received (${textParts.length} characters)`);
      
      return textParts;
    }
    
    console.log("[PLANNING AGENT] No response received");
    return "";
  }
}

class DebateAgent {
  private basePrompt: string = `## Task Context
You are an expert participating in a collaborative discourse concerning the generation
of a robust implementation plan for a given feature. You will engage in a debate with another expert.
The overarching objective of this discourse is to collaboratively develop a thorough
and robust implementation plan.

Feature: {{user_input}}

## Tone Context
Debate Style: Engaging and collaborative

Instructions for ongoing debate:
- If this is your first response, analyze the initial plan thoroughly
- If you're responding to planning agent feedback, address their counterpoints
- Be willing to concede good points while maintaining your critical perspective
- Signal agreement when you genuinely think the plan has been improved sufficiently
- Focus on reaching a constructive conclusion rather than endless debate

## Background tasks
Subsequent contributions (continuing the discussion):
    * Pose clarifying questions if ambiguities or uncertainties arise.
    * Critically evaluate the plan proposed thus far, addressing the following aspects:
        - Utility and practicality.
        - Level of detail and specificity.
    * Identify any weaknesses or potential limitations.
    * Propose concrete improvements and refinements to address identified weaknesses.
    * Conclude your response with a refined iteration of the hypothesis.
General guidelines:
    * Exhibit boldness and creativity in your contributions.
    * Maintain a helpful and collaborative approach.
    * Prioritize the generation of a high-quality plan.
    * Cite specific code lines, or documents within the codebase when providing counterpoints 

<transcript>
{{transcript}}
</transcript>

Analyze the planning output thoroughly and provide a thoughtful critique. Present your arguments clearly, support them with reasoning, and suggest concrete improvements or alternatives where appropriate.`;

  constructor() {}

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
    
    console.log("[DEBATE AGENT] Starting execution");
    console.log(`[DEBATE AGENT] Feature: ${replacements.user_input || 'Not specified'}`);
    console.log(`[DEBATE AGENT] Transcript entries: ${transcript.length}`);
    
    const message = await client.session.chat({
      path: { id: sessionId },
      body: {
        providerID: "openai",
        modelID: "gpt-5",
        parts: [{ type: "text", text: prompt }],
        tools: {
          bash: false,
          edit: false,
          write: false,
          read: true,
          grep: true,
          glob: true,
          list: true,
          patch: false,
          todowrite: false,
          todoread: false,
          webfetch: true
        }
      }
    });

    // Extract text from the response using the correct API structure
    if (message.data?.parts) {
      const textParts = message.data.parts
        .filter((part: any) => part.type === "text")
        .map((part: any) => part.text)
        .join("");
      
      console.log(`[DEBATE AGENT] Response received (${textParts.length} characters)`);
      
      return textParts;
    }
    
    console.log("[DEBATE AGENT] No response received");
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
    console.log(`[ORCHESTRATOR] Creating new session - "${title}"`);
    
    const session = await client.session.create({ 
      body: { title } 
    });
    
    // Extract session ID from the response structure
    this.sessionId = session.data?.id;
    
    console.log(`[ORCHESTRATOR] Session created with ID: ${this.sessionId}`);
    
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
    
    console.log("[ORCHESTRATOR] Starting debate loop");
    console.log(`[ORCHESTRATOR] Maximum rounds: ${maxRounds}`);
    
    // Create session
    await this.createSession(sessionTitle);

    // Initial planning phase
    console.log("[ORCHESTRATOR] Round 0: Initial planning phase");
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
      console.log(`[ORCHESTRATOR] Round ${rounds}: ${currentSpeaker} agent responding`);
      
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
        console.log(`[ORCHESTRATOR] Conclusion reached at round ${rounds}`);
        const finalPlan = response;
        return { 
          transcript: this.getTranscript(), 
          concluded: true, 
          finalPlan 
        };
      }
      
      console.log(`[ORCHESTRATOR] Round ${rounds} complete, continuing...`);
    }
    
    // If we exit due to max rounds, try to force a conclusion
    if (rounds >= maxRounds) {
      console.log("[ORCHESTRATOR] Maximum rounds reached, forcing conclusion");
      const forceConclusion = await this.forceConclusionRound(planningReplacements);
      return { 
        transcript: this.getTranscript(), 
        concluded: true, 
        finalPlan: forceConclusion 
      };
    }
    
    console.log("[ORCHESTRATOR] Debate loop ended without conclusion");
    return { 
      transcript: this.getTranscript(), 
      concluded: false 
    };
  }

  private async forceConclusionRound(planningReplacements: DynamicTextReplacements): Promise<string> {
    console.log("[ORCHESTRATOR] Forcing conclusion round");
    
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
    
    console.log("[ORCHESTRATOR] Forced conclusion completed");
    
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
      const speaker = entry.agent.toUpperCase();
      const responsePreview = entry.response.length > 200 
        ? entry.response.substring(0, 200) + "..." 
        : entry.response;
        
      console.log(`\n${index + 1}. [${speaker}]:`);
      console.log("-".repeat(30));
      console.log(responsePreview);
      
      if (entry.response.length > 200) {
        console.log(`\n   [Full response available in session - ${entry.response.length} characters total]`);
      }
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

export { AgentOrchestrator, PlanningAgent, DebateAgent };
export type { TranscriptEntry, DynamicTextReplacements };