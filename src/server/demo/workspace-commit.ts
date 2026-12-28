import {AsyncLocalStorage} from 'node:async_hooks'

// The IAM transaction owns the locks. Check its liveness and session expiry
// before returning control to the separate synthetic transaction's commit.
export const workspaceCommit = new AsyncLocalStorage<()=>Promise<void>>()
