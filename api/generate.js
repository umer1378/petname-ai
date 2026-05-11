// api/generate.js
// Vercel Serverless Function
// Runs on Vercel's server — API key is safe, no CORS issues

const https = require('https');

module.exports = async function (req, res) {

  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { pet, description, style } = req.body;

    if (!pet || !description) {
      return res.status(400).json({ error: 'Missing pet or description' });
    }

    const styleNote = style ? ' The names must be in a ' + style + ' style.' : '';

    const systemPrompt =
      'You are a world-class creative pet naming expert. ' +
      'Generate exactly 5 unique, creative, meaningful pet names. ' +
      'Respond ONLY with a valid JSON array — no markdown, no backticks, no extra text. ' +
      'Format: [{"name":"Name","meaning":"1-2 sentences why this name suits this pet."}]';

    const userMessage =
      'Pet type: ' + pet + '. ' +
      'Description: ' + description + '.' + styleNote +
      ' Give me 5 perfect creative names tailored to this specific pet.';

    const requestBody = JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }]
    });

    // Call Anthropic from server — no CORS problem here
    const result = await new Promise((resolve, reject) => {
      const request = https.request(
        {
          hostname: 'api.anthropic.com',
          path: '/v1/messages',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': process.env.ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01',
            'Content-Length': Buffer.byteLength(requestBody)
          }
        },
        (response) => {
          let data = '';
          response.on('data', chunk => { data += chunk; });
          response.on('end', () => resolve({ status: response.statusCode, body: data }));
        }
      );
      request.on('error', reject);
      request.write(requestBody);
      request.end();
    });

    const anthropicData = JSON.parse(result.body);

    if (result.status !== 200) {
      return res.status(result.status).json({
        error: anthropicData.error?.message || 'Anthropic API error'
      });
    }

    const raw   = anthropicData.content[0].text.trim();
    const clean = raw.replace(/```json/g, '').replace(/```/g, '').trim();
    const names = JSON.parse(clean);

    return res.status(200).json({ names });

  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error' });
  }
};
