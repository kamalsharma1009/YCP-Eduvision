import test from 'node:test';
import assert from 'node:assert/strict';
import { env } from '../src/config/env.js';
import {
  COMPILER_MAP,
  executeWithOnlineCompiler,
} from '../src/services/code-execution/onlineCompiler.provider.js';
import { executeCodeAgainstTestCases, runCustomCode } from '../src/services/code-execution/codeExecution.service.js';

function createMockFetch(handler) {
  return async (url, options) => {
    const body = JSON.parse(options.body);
    const result = await handler(url, options, body);
    return {
      ok: (result.httpStatus || 200) >= 200 && (result.httpStatus || 200) < 300,
      status: result.httpStatus || 200,
      statusText: result.statusText || 'OK',
      json: async () => result.json,
      text: async () => JSON.stringify(result.json || {}),
    };
  };
}

test('C Hello World executes via OnlineCompiler provider', async () => {
  env.onlineCompilerApiKey = 'test-key';
  const mockFetch = createMockFetch((_url, options, body) => {
    assert.equal(options.headers.Authorization, 'test-key');
    assert.equal(body.compiler, COMPILER_MAP.C);
    return {
      json: { output: 'Hello, World!\n', error: '', status: 'success', exit_code: 0, time: '0.02', memory: '2048' },
    };
  });

  const res = await executeWithOnlineCompiler({
    sourceCode: '#include <stdio.h>\nint main(){printf("Hello, World!\\n");return 0;}',
    language: 'C',
    stdin: '',
    expectedOutput: 'Hello, World!',
    fetchImpl: mockFetch,
  });

  assert.equal(res.verdict, 'ACCEPTED');
  assert.equal(res.passed, true);
  assert.equal(res.stdout, 'Hello, World!');
  assert.equal(res.isDemoMode, false);
});

test('C++ Addition of two numbers executes with stdin', async () => {
  env.onlineCompilerApiKey = 'test-key';
  const mockFetch = createMockFetch((_url, _opts, body) => {
    assert.equal(body.compiler, COMPILER_MAP.CPP);
    assert.equal(body.input, '4 6');
    return {
      json: { output: '10\n', error: '', status: 'success', exit_code: 0, time: '0.03', memory: '3072' },
    };
  });

  const res = await executeWithOnlineCompiler({
    sourceCode: '#include <iostream>\nusing namespace std;\nint main(){int a,b;cin>>a>>b;cout<<a+b;return 0;}',
    language: 'CPP',
    stdin: '4 6',
    expectedOutput: '10',
    fetchImpl: mockFetch,
  });

  assert.equal(res.verdict, 'ACCEPTED');
  assert.equal(res.passed, true);
});

test('Java Hello World executes via OnlineCompiler provider', async () => {
  env.onlineCompilerApiKey = 'test-key';
  const mockFetch = createMockFetch((_url, _opts, body) => {
    assert.equal(body.compiler, COMPILER_MAP.JAVA);
    return {
      json: { output: 'Hello, Java!\n', error: '', status: 'success', exit_code: 0, time: '0.15', memory: '32768' },
    };
  });

  const res = await executeWithOnlineCompiler({
    sourceCode: 'public class Main { public static void main(String[] args) { System.out.println("Hello, Java!"); } }',
    language: 'JAVA',
    expectedOutput: 'Hello, Java!',
    fetchImpl: mockFetch,
  });

  assert.equal(res.verdict, 'ACCEPTED');
  assert.equal(res.passed, true);
});

test('Python Addition of two numbers handles empty and normal input', async () => {
  env.onlineCompilerApiKey = 'test-key';
  const mockFetch = createMockFetch((_url, _opts, body) => {
    assert.equal(body.compiler, COMPILER_MAP.PYTHON);
    if (body.input === '') {
      return { json: { output: '0\n', error: '', status: 'success', exit_code: 0, time: '0.01', memory: '10240' } };
    }
    return { json: { output: '15\n', error: '', status: 'success', exit_code: 0, time: '0.01', memory: '10240' } };
  });

  const emptyRes = await executeWithOnlineCompiler({
    sourceCode: 'print(0)',
    language: 'PYTHON',
    stdin: '',
    fetchImpl: mockFetch,
  });
  assert.equal(emptyRes.verdict, 'ACCEPTED');
  assert.equal(emptyRes.stdout, '0');

  const addRes = await executeWithOnlineCompiler({
    sourceCode: 'a,b=map(int,input().split());print(a+b)',
    language: 'PYTHON',
    stdin: '7 8',
    expectedOutput: '15',
    fetchImpl: mockFetch,
  });
  assert.equal(addRes.passed, true);
});

test('Compilation error is classified accurately', async () => {
  env.onlineCompilerApiKey = 'test-key';
  const mockFetch = createMockFetch(() => ({
    json: {
      output: '',
      error: "main.cpp: In function 'int main()':\nmain.cpp:3:5: error: expected ';' before 'return'",
      status: 'error',
      exit_code: 1,
    },
  }));

  const res = await executeWithOnlineCompiler({
    sourceCode: 'int main(){ int x = 1 return 0; }',
    language: 'CPP',
    fetchImpl: mockFetch,
  });

  assert.equal(res.verdict, 'COMPILATION_ERROR');
  assert.equal(res.passed, false);
  assert.match(res.compileOutput, /error: expected/i);
});

test('Runtime error is classified accurately', async () => {
  env.onlineCompilerApiKey = 'test-key';
  const mockFetch = createMockFetch(() => ({
    json: {
      output: '',
      error: 'Traceback (most recent call last):\nZeroDivisionError: division by zero',
      status: 'error',
      exit_code: 1,
    },
  }));

  const res = await executeWithOnlineCompiler({
    sourceCode: 'print(1/0)',
    language: 'PYTHON',
    fetchImpl: mockFetch,
  });

  assert.equal(res.verdict, 'RUNTIME_ERROR');
  assert.equal(res.passed, false);
  assert.match(res.stderr, /ZeroDivisionError/);
});

test('Wrong answer is detected when stdout differs from expectedOutput', async () => {
  env.onlineCompilerApiKey = 'test-key';
  const mockFetch = createMockFetch(() => ({
    json: { output: '42\n', error: '', status: 'success', exit_code: 0 },
  }));

  const res = await executeWithOnlineCompiler({
    sourceCode: 'print(42)',
    language: 'PYTHON',
    expectedOutput: '99',
    fetchImpl: mockFetch,
  });

  assert.equal(res.verdict, 'WRONG_ANSWER');
  assert.equal(res.passed, false);
});

test('Multiple test cases mask hidden test outputs', async () => {
  const executor = async ({ stdin, expectedOutput }) => {
    const out = stdin === '1 2' ? '3' : '99';
    return {
      verdict: out === expectedOutput ? 'ACCEPTED' : 'WRONG_ANSWER',
      statusDescription: out === expectedOutput ? 'Accepted' : 'Wrong Answer',
      stdout: out,
      stderr: '',
      compileOutput: '',
      timeSec: 0.02,
      memoryKb: 4096,
      passed: out === expectedOutput,
      isDemoMode: false,
    };
  };

  const execution = await executeCodeAgainstTestCases(
    {
      sourceCode: 'print(sum(map(int, input().split())))',
      language: 'PYTHON',
      testCases: [
        { id: 'tc-1', input: '1 2', expectedOutput: '3', isHidden: false, weight: 1 },
        { id: 'tc-2', input: '5 5', expectedOutput: '10', isHidden: true, weight: 2 },
      ],
    },
    { executor }
  );

  assert.equal(execution.overallStatus, 'WRONG_ANSWER');
  assert.equal(execution.results[0].actualOutput, '3');
  assert.equal(execution.results[1].actualOutput, null);
  assert.equal(execution.results[1].passed, false);
});

test('API authentication failure throws clear 502 error', async () => {
  env.onlineCompilerApiKey = 'bad-key';
  const mockFetch = createMockFetch(() => ({ httpStatus: 401, statusText: 'Unauthorized', json: {} }));

  await assert.rejects(
    () =>
      executeWithOnlineCompiler({
        sourceCode: 'print(1)',
        language: 'PYTHON',
        fetchImpl: mockFetch,
      }),
    (err) => err.statusCode === 502 && /authentication failed/i.test(err.message)
  );
});

test('API timeout throws clear 504 error', async () => {
  env.onlineCompilerApiKey = 'test-key';
  const timeoutFetch = async () => {
    const err = new Error('The operation timed out');
    err.name = 'TimeoutError';
    throw err;
  };

  await assert.rejects(
    () =>
      executeWithOnlineCompiler({
        sourceCode: 'while True: pass',
        language: 'PYTHON',
        fetchImpl: timeoutFetch,
      }),
    (err) => err.statusCode === 504 && /timed out/i.test(err.message)
  );
});

test('Demo mode works when CODING_DEMO_MODE=true', async () => {
  const prev = env.codingDemoMode;
  env.codingDemoMode = true;
  try {
    const res = await runCustomCode({
      sourceCode: 'print("Hello Demo")',
      language: 'PYTHON',
      stdin: 'test',
    });
    assert.equal(res.isDemoMode, true);
    assert.equal(res.passed, true);
  } finally {
    env.codingDemoMode = prev;
  }
});
