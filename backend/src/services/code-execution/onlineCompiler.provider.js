import { env } from '../../config/env.js';
import { AppError } from '../../middleware/errorHandler.js';

export const COMPILER_MAP = {
  C: 'gcc-15',
  CPP: 'g++-15',
  JAVA: 'openjdk-25',
  PYTHON: 'python-3.14',
};

const DEFAULT_TIMEOUT_MS = 25000;

/**
 * Classifies non-zero exit codes and stderr into exam verdicts.
 */
function classifyError({ exitCode, errorText, language }) {
  const err = (errorText || '').trim();

  if (exitCode === 124) {
    return {
      verdict: 'TIME_LIMIT_EXCEEDED',
      statusDescription: 'Time Limit Exceeded',
      compileOutput: '',
      stderr: err || 'Execution timed out.',
    };
  }

  if (exitCode === 137) {
    return {
      verdict: 'RUNTIME_ERROR',
      statusDescription: 'Memory Limit Exceeded',
      compileOutput: '',
      stderr: err || 'Process killed (memory limit exceeded).',
    };
  }

  if (exitCode === -1) {
    return {
      verdict: 'SYSTEM_ERROR',
      statusDescription: 'Internal Execution Error',
      compileOutput: '',
      stderr: err || 'Internal execution failure on provider.',
    };
  }

  const isCompileError =
    (language === 'PYTHON' && /(SyntaxError|IndentationError|TabError):/i.test(err)) ||
    ((language === 'C' || language === 'CPP') &&
      /(error:|fatal error:|undefined reference|ld returned \d+ exit status)/i.test(err)) ||
    (language === 'JAVA' && /(\.java:\d+: error:|javac)/i.test(err));

  if (isCompileError) {
    return {
      verdict: 'COMPILATION_ERROR',
      statusDescription: 'Compilation Error',
      compileOutput: err,
      stderr: '',
    };
  }

  return {
    verdict: 'RUNTIME_ERROR',
    statusDescription: 'Runtime Error',
    compileOutput: '',
    stderr: err || `Process exited with code ${exitCode}`,
  };
}

/**
 * Executes code using OnlineCompiler.io synchronous API.
 * Official endpoint: POST https://api.onlinecompiler.io/api/run-code-sync/
 * Header: Authorization: <API_KEY>
 */
export async function executeWithOnlineCompiler({
  sourceCode,
  language,
  stdin = '',
  expectedOutput,
  fetchImpl = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  const compiler = COMPILER_MAP[language];
  if (!compiler) {
    throw new AppError(`Unsupported coding language: ${language}`, 400);
  }

  if (!env.onlineCompilerApiKey) {
    throw new AppError(
      'OnlineCompiler.io API key is missing. Set ONLINECOMPILER_API_KEY in backend/.env.',
      503
    );
  }

  const apiUrl = env.onlineCompilerApiUrl || 'https://api.onlinecompiler.io/api/run-code-sync/';

  let response;
  try {
    response = await fetchImpl(apiUrl, {
      method: 'POST',
      headers: {
        Authorization: env.onlineCompilerApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        compiler,
        code: sourceCode,
        input: stdin ?? '',
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new AppError('Code execution request timed out while waiting for OnlineCompiler.io.', 504);
    }
    throw new AppError(`Unable to reach OnlineCompiler.io: ${err.message}`, 503);
  }

  if (response.status === 401 || response.status === 403) {
    throw new AppError('OnlineCompiler.io authentication failed. Please verify ONLINECOMPILER_API_KEY.', 502);
  }

  if (response.status === 429) {
    throw new AppError('OnlineCompiler.io rate limit exceeded. Please wait and try again.', 429);
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new AppError(`OnlineCompiler.io error (${response.status}): ${text || response.statusText}`, 502);
  }

  const data = await response.json();
  const stdout = (data.output || '').replace(/\r\n/g, '\n').trimEnd();
  const errorText = (data.error || '').replace(/\r\n/g, '\n').trimEnd();
  const exitCode = typeof data.exit_code === 'number' ? data.exit_code : data.status === 'success' ? 0 : 1;
  const timeSec = data.time !== undefined && data.time !== null ? Number(data.time) : null;
  const memoryKb = data.memory !== undefined && data.memory !== null ? Number(data.memory) : null;

  if (exitCode !== 0 || data.status === 'error') {
    const classified = classifyError({ exitCode, errorText, language });
    return {
      verdict: classified.verdict,
      statusDescription: classified.statusDescription,
      stdout,
      stderr: classified.stderr,
      compileOutput: classified.compileOutput,
      timeSec: Number.isFinite(timeSec) ? timeSec : null,
      memoryKb: Number.isFinite(memoryKb) ? memoryKb : null,
      passed: false,
      isDemoMode: false,
    };
  }

  if (expectedOutput !== undefined) {
    const normalizedExpected = expectedOutput.replace(/\r\n/g, '\n').trimEnd();
    const passed = stdout === normalizedExpected;
    return {
      verdict: passed ? 'ACCEPTED' : 'WRONG_ANSWER',
      statusDescription: passed ? 'Accepted' : 'Wrong Answer',
      stdout,
      stderr: errorText,
      compileOutput: '',
      timeSec: Number.isFinite(timeSec) ? timeSec : null,
      memoryKb: Number.isFinite(memoryKb) ? memoryKb : null,
      passed,
      isDemoMode: false,
    };
  }

  return {
    verdict: 'ACCEPTED',
    statusDescription: 'Executed Successfully',
    stdout,
    stderr: errorText,
    compileOutput: '',
    timeSec: Number.isFinite(timeSec) ? timeSec : null,
    memoryKb: Number.isFinite(memoryKb) ? memoryKb : null,
    passed: true,
    isDemoMode: false,
  };
}
