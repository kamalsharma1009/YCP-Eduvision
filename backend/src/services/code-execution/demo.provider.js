/**
 * Demo code execution provider used when CODING_DEMO_MODE=true.
 * Clearly marks all responses with isDemoMode: true.
 */
export async function executeWithDemoProvider({ sourceCode, language, stdin = '', expectedOutput }) {
  const code = (sourceCode || '').trim();

  if (!code || code.length < 10) {
    return {
      verdict: 'COMPILATION_ERROR',
      statusDescription: 'Compilation Error (Demo Mode)',
      stdout: '',
      stderr: '',
      compileOutput: 'Demo validation: source code is empty or too short.',
      timeSec: 0.01,
      memoryKb: 1024,
      passed: false,
      isDemoMode: true,
    };
  }

  if (code.includes('SYNTAX_ERROR')) {
    return {
      verdict: 'COMPILATION_ERROR',
      statusDescription: 'Compilation Error (Demo Mode)',
      stdout: '',
      stderr: '',
      compileOutput: `Simulated ${language} syntax error near line 1`,
      timeSec: 0.02,
      memoryKb: 2048,
      passed: false,
      isDemoMode: true,
    };
  }

  const simulatedOutput =
    expectedOutput !== undefined ? expectedOutput.trimEnd() : `Demo output for input: ${stdin}`;
  const passed =
    expectedOutput !== undefined ? simulatedOutput === expectedOutput.trimEnd() : true;

  return {
    verdict: passed ? 'ACCEPTED' : 'WRONG_ANSWER',
    statusDescription: passed ? 'Accepted (Demo Mode)' : 'Wrong Answer (Demo Mode)',
    stdout: simulatedOutput,
    stderr: '',
    compileOutput: '',
    timeSec: 0.04,
    memoryKb: 8192,
    passed,
    isDemoMode: true,
  };
}
