# AI Agents Repository

This repository demonstrates how to bundle and use the opencode SDK in a single-file binary for creating conversational AI agents that can debate and collaborate on implementation plans.

## Architecture Overview

The repository contains three main components:

- **cc-base/**: Claude Code base configuration with agents and commands
- **opencode-base/**: Base opencode configuration with agents and commands  
- **opencode-debate/**: Standalone debate system with bundled opencode SDK

## SDK Bundling Strategy

The opencode SDK is bundled into a single executable using Bun's native bundling capabilities. Here's how it works:

### 1. SDK Distribution Structure

The opencode SDK is pre-compiled and distributed in the `opencode-debate/sdk-dist/` directory:

```
sdk-dist/
├── gen/                    # Generated client code
│   ├── client/            # Core client functionality
│   ├── core/              # Authentication, serialization, params
│   ├── *.gen.js           # Generated SDK files
├── client.js              # Main client export
├── index.js               # Package entry point
└── server.js              # Server utilities
```

### 2. Bundling Configuration

The project uses Bun's built-in bundling with configuration in `bunfig.toml`:

```toml
[bundle]
minify = true              # Minifies the output for smaller binary size
```

TypeScript configuration in `tsconfig.json` is optimized for bundling:

```json
{
  "compilerOptions": {
    "module": "Preserve",           # Preserves module format for bundler
    "moduleResolution": "bundler",  # Uses bundler-specific resolution
    "noEmit": true,                # No separate compilation step needed
    "allowImportingTsExtensions": true
  }
}
```

### 3. Single File Binary Creation

The main application `ai-agents.ts` imports the bundled SDK:

```typescript
import { createOpencodeClient } from "./sdk-dist/client.js";
```

This creates a self-contained executable when run with Bun:

```bash
bun ai-agents.ts "Create a user authentication system"
```

### 4. SDK Usage Pattern

The bundled SDK provides a clean interface for creating opencode clients:

```typescript
const client = createOpencodeClient({
  baseUrl: "http://localhost:4096",
});

// Use client for session management and chat
const session = await client.session.create({ 
  body: { title: "Planning Session" } 
});

const message = await client.session.chat({
  path: { id: sessionId },
  body: {
    providerID: "anthropic", 
    modelID: "claude-3-5-sonnet-20241022",
    parts: [{ type: "text", text: prompt }],
  }
});
```

## Key Benefits of This Bundling Approach

1. **Self-Contained Distribution**: No need to install separate SDK packages
2. **Fast Startup**: Pre-compiled SDK reduces initialization time
3. **Version Lock**: Bundled SDK ensures consistent behavior across environments
4. **Simplified Deployment**: Single binary with all dependencies included
5. **Cross-Platform**: Bun handles platform-specific bundling automatically

## Development Workflow

### Running the Debate System

```bash
cd opencode-debate
bun install
bun ai-agents.ts "Implement user authentication with JWT tokens"
```

### Adding New Agents

1. Define agent prompts in the `PlanningAgent` or `DebateAgent` classes
2. The bundled SDK handles all communication with the opencode backend
3. No need to rebuild or reinstall - changes are reflected immediately

### Building for Production

The project is already optimized for production use. Bun's bundler:

- Automatically tree-shakes unused code
- Minifies output for smaller size
- Handles all TypeScript compilation
- Bundles everything into a single executable

## Comparison with Traditional Approaches

| Approach | Pros | Cons |
|----------|------|------|
| **Bundled SDK (This Project)** | Fast startup, self-contained, version-locked | Larger binary size |
| **npm install @opencode-ai/sdk** | Smaller download, automatic updates | Dependency management, version conflicts |
| **Docker Container** | Isolated environment | Overhead, complexity |

## Files Structure

```
agents/
├── cc-base/                 # Claude Code configuration
├── opencode-base/           # Base opencode setup
├── opencode-debate/         # Main debate application
│   ├── sdk-dist/           # Pre-bundled opencode SDK
│   ├── ai-agents.ts        # Main executable
│   ├── bunfig.toml         # Bun configuration
│   ├── tsconfig.json       # TypeScript config for bundling
│   └── package.json        # Dependencies
└── README.md               # This file
```

## Getting Started

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd agents
   ```

2. **Install dependencies**
   ```bash
   cd opencode-debate
   bun install
   ```

3. **Run the debate system**
   ```bash
   bun ai-agents.ts "Your implementation task here"
   ```

4. **Start opencode backend** (if running locally)
   ```bash
   # In another terminal
   opencode serve --port 4096
   ```

The bundled SDK approach provides an optimal balance of performance, simplicity, and maintainability for AI agent applications that need to integrate with the opencode platform.