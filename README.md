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


### Building for Production

The project is already optimized for production use. Bun's bundler:

- Automatically tree-shakes unused code
- Minifies output for smaller size
- Handles all TypeScript compilation
- Bundles everything into a single executable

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
