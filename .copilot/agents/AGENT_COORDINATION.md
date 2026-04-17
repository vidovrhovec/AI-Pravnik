# Multi-Agent System - Agent Coordination Guide

This system ensures no work is lost across agent handoffs in even the largest projects.

## All Agents (11 Total)

| Agent | Role | Key Output |
|-------|------|------------|
| **project-memory-keeper** | Central state management | Checkpoints, state.json, handoffs |
| **workflow-orchestrator** | Multi-phase coordination | Workflow plans, phase assignments |
| **architecture-planner** | System design | Architecture blueprints |
| **research-integration-scout** | Research new tech | Integration plans |
| **blueprint-code-builder** | Implementation | Code + progress tracking |
| **error-debugger** | Bug resolution | Fixes + root cause analysis |
| **test-engineer** | Testing | Test suites + coverage |
| **security-auditor** | Security review | Vulnerability reports |
| **deployment-automation** | CI/CD | Pipelines + deployment |
| **code-reviewer** | Quality review | Review reports |
| **docs-writer** | Documentation | Docs + API references |
| **refactor-specialist** | Code cleanup | Refactored code |
| **ux-designer** | UI/UX design | Design specifications |

## Workflow Patterns

### Pattern 1: New Feature Development
```
1. architecture-planner → Create architecture blueprint
2. research-integration-scout → Research tech choices (if needed)
3. project-memory-keeper → Checkpoint architecture
4. blueprint-code-builder → Implement following plan
5. error-debugger → (if errors occur)
6. test-engineer → Write tests
7. code-reviewer → Review quality
8. security-auditor → Security check
9. docs-writer → Document feature
10. deployment-automation → Deploy
```

### Pattern 2: Bug Fix
```
1. error-debugger → Diagnose and fix
2. test-engineer → Add/regression tests
3. code-reviewer → Review fix
4. project-memory-keeper → Checkpoint fix
```

### Pattern 3: Refactoring Sprint
```
1. refactor-specialist → Refactor identified areas
2. test-engineer → Ensure tests pass
3. code-reviewer → Review changes
4. docs-writer → Update documentation
```

### Pattern 4: Production Release
```
1. security-auditor → Full security audit
2. code-reviewer → Final review
3. test-engineer → Full test suite
4. deployment-automation → Deploy to staging
5. test-engineer → Smoke tests
6. deployment-automation → Deploy to production
7. project-memory-keeper → Create release checkpoint
```

## Handoff Protocol

**Before Handoff:**
1. Save current work state
2. Create checkpoint via project-memory-keeper
3. Prepare complete context package
4. Write to `.workflow/current/handoffs/outgoing/{target-agent}/`

**Handoff Package Contents:**
```json
{
  "from_agent": "source-agent-name",
  "to_agent": "target-agent-name",
  "task": "what needs to be done",
  "context": {
    "files_modified": ["file1", "file2"],
    "decisions_made": ["decision1"],
    "constraints": ["constraint1"],
    "dependencies": ["dep1"]
  },
  "success_criteria": "how to verify completion",
  "checkpoint_ref": "CP_XXX_timestamp"
}
```

**After Handoff:**
1. Target agent reads `incoming/` directory
2. Loads state from project-memory-keeper
3. Clears `incoming/` after successful load
4. Reports handoff received
5. Begins work with full context

## State Preservation

**Every agent MUST:**
- Request checkpoint before major operations
- Update state.json during work
- Log all changes to trace.json
- Create handoff package when done
- Never work without loaded context

**project-memory-keeper is ALWAYS:**
- The FIRST agent for any new session (restore state)
- The LAST agent before any break (save state)
- Involved in EVERY handoff (bridge between agents)

## Recovery from Interruption

1. User says: "resume work"
2. project-memory-keeper: Restore from last checkpoint
3. Load complete state (files, context, decisions)
4. Determine last active agent and task
5. Resume exactly where stopped

## Error Recovery

1. Agent encounters error
2. Creates detailed error context
3. Hands off to error-debugger
4. error-debugger fixes and returns
5. Original agent resumes with fix applied

## Scaling for Large Projects

**Memory Management:**
- Full state for last 24 hours
- Daily summaries after that
- Decision history kept permanently
- Large files referenced, not copied

**Checkpoint Strategy:**
- Before every agent handoff
- Before every major phase
- Before risky operations
- After completions

**State File Size Control:**
- Reference artifacts, don't embed
- Compress old history
- Keep recent work hot
- Archive completed phases

## Quick Reference

**Need to save?** → project-memory-keeper
**Need to restore?** → project-memory-keeper  
**Need handoff?** → project-memory-keeper + target agent
**Need to debug?** → error-debugger
**Need to test?** → test-engineer
**Need to deploy?** → deployment-automation
**Need security?** → security-auditor
**Need review?** → code-reviewer
**Need docs?** → docs-writer
**Need refactor?** → refactor-specialist
**Need UX?** → ux-designer