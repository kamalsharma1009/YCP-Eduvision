import { env } from '../../config/env.js';
import { AppError } from '../../middleware/errorHandler.js';
import { executeWithOnlineCompiler } from './onlineCompiler.provider.js';
import { executeWithDemoProvider } from './demo.provider.js';

function selectExecutor(overrideExecutor) {
  if (overrideExecutor) return overrideExecutor;
  if (env.codingDemoMode) return executeWithDemoProvider;

  if (env.codeExecutionProvider === 'onlinecompiler') {
    return executeWithOnlineCompiler;
  }

  throw new AppError(`Unsupported CODE_EXECUTION_PROVIDER: ${env.codeExecutionProvider}`, 500);
}

/**
 * Runs custom stdin input for the IDE "Run Code" action.
 */
export async function runCustomCode(
  { sourceCode, language, stdin = '' },
  { executor } = {}
) {
  const run = selectExecutor(executor);
  return run({ sourceCode, language, stdin });
}

/**
 * Executes a submission against all test cases (sample + hidden).
 * Hidden test case inputs/expected outputs are never exposed to the caller's response.
 */
export async function executeCodeAgainstTestCases(
  { sourceCode, language, testCases },
  { executor } = {}
) {
  const run = selectExecutor(executor);
  const results = [];
  let compileOutput = null;
  let overallStatus = 'ACCEPTED';
  let isDemoMode = false;

  for (const tc of testCases) {
    const exec = await run({
      sourceCode,
      language,
      stdin: tc.input,
      expectedOutput: tc.expectedOutput,
    });

    if (exec.isDemoMode) {
      isDemoMode = true;
    }

    if (exec.compileOutput && !compileOutput) {
      compileOutput = exec.compileOutput;
    }

    if (!exec.passed && overallStatus === 'ACCEPTED') {
      overallStatus = exec.verdict || 'WRONG_ANSWER';
    }

    results.push({
      testCaseId: tc.id,
      isHidden: tc.isHidden,
      weight: tc.weight || 1,
      passed: exec.passed,
      status: exec.statusDescription,
      actualOutput: tc.isHidden ? null : exec.stdout,
      stderr: tc.isHidden ? null : exec.stderr || null,
      timeSec: exec.timeSec,
      memoryKb: exec.memoryKb,
    });

    // Short-circuit remaining test cases if compilation failed
    if (exec.verdict === 'COMPILATION_ERROR') {
      break;
    }
  }

  return {
    overallStatus,
    compileOutput,
    isDemoMode,
    results,
  };
}
