const axios = require('axios');
const { SUPPORTED_LANGUAGES } = require('../config/languages');

const encodeBase64 = (str) => Buffer.from(str || '', 'utf8').toString('base64');
const decodeBase64 = (b64) => (b64 ? Buffer.from(b64, 'base64').toString('utf8') : '');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizeJavaSource = (sourceCode) => {
  if (/\bclass\s+Main\b/.test(sourceCode)) {
    return sourceCode;
  }
  const match = sourceCode.match(/\bpublic\s+class\s+([A-Za-z_]\w*)/);
  if (!match) {
    return sourceCode;
  }
  const className = match[1];
  return sourceCode.replace(new RegExp(`\\b${className}\\b`, 'g'), 'Main');
};

exports.executeCode = async (req, res, next) => {
  try {
    const { language, sourceCode, stdin = '' } = req.body;

    if (!language || !SUPPORTED_LANGUAGES[language]) {
      return res.status(400).json({ message: 'Unsupported programming language.' });
    }

    const langConfig = SUPPORTED_LANGUAGES[language];
    if (!langConfig.executable || !langConfig.judge0Id) {
      return res.status(400).json({
        message: `${langConfig.label} is a markup/style language and uses the Live Browser Preview instead of Judge0 execution.`,
      });
    }

    if (typeof sourceCode !== 'string' || !sourceCode.trim()) {
      return res.status(400).json({ message: 'Source code cannot be empty.' });
    }

    const baseUrl = (process.env.JUDGE0_API_URL || 'https://ce.judge0.com').replace(/\/+$/, '');
    const apiKey = (process.env.JUDGE0_API_KEY || '').trim();
    const apiHost = (process.env.JUDGE0_API_HOST || '').trim();

    const isRapidApi = baseUrl.includes('rapidapi.com');
    if (isRapidApi && (!apiKey || apiKey === 'your_judge0_rapidapi_key_here')) {
      return res.status(503).json({
        message:
          'Judge0 RapidAPI key is not configured. Add your JUDGE0_API_KEY in backend/.env or set JUDGE0_API_URL=https://ce.judge0.com.',
        code: 'JUDGE0_NOT_CONFIGURED',
      });
    }

    const preparedSource =
      language === 'java' ? normalizeJavaSource(sourceCode) : sourceCode;

    const headers = {
      'Content-Type': 'application/json',
    };
    if (apiKey) {
      headers['X-RapidAPI-Key'] = apiKey;
    }
    if (apiHost) {
      headers['X-RapidAPI-Host'] = apiHost;
    }

    const submitResponse = await axios.post(
      `${baseUrl}/submissions?base64_encoded=true&wait=true`,
      {
        language_id: langConfig.judge0Id,
        source_code: encodeBase64(preparedSource),
        stdin: encodeBase64(stdin),
      },
      { headers, timeout: 25000 }
    );

    let result = submitResponse.data;

    // Poll if Judge0 returned a token while still In Queue (1) or Processing (2)
    if (result?.token && (!result.status || result.status.id <= 2)) {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        await sleep(1000);
        const pollResponse = await axios.get(
          `${baseUrl}/submissions/${result.token}?base64_encoded=true`,
          { headers, timeout: 15000 }
        );
        result = pollResponse.data;
        if (result?.status && result.status.id > 2) break;
      }
    }

    return res.json({
      status: result.status || { id: 0, description: 'Unknown' },
      stdout: decodeBase64(result.stdout),
      stderr: decodeBase64(result.stderr),
      compileOutput: decodeBase64(result.compile_output),
      message: decodeBase64(result.message),
      time: result.time || null,
      memory: result.memory || null,
      language: langConfig.label,
    });
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const status = err.response?.status || 502;
      const upstreamMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Judge0 execution service error.';
      return res.status(status >= 400 && status < 600 ? status : 502).json({
        message: `Judge0 API error: ${upstreamMessage}`,
      });
    }
    next(err);
  }
};
