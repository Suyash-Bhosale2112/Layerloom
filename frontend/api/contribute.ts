export const config = {
  runtime: 'edge'
};

interface ContributePayload {
  fileName: string;
  category: string;
  layerName: string;
  attribution: string;
  description: string;
  contentBase64: string;
}

const ALLOWED_EXTENSIONS = ['.pmtiles', '.geojson', '.json'];

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const body = (await req.json()) as ContributePayload;
    const rawName = (body.fileName || '').trim();
    const safeFileName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const safeCategory = (body.category || 'Community').replace(/[^a-zA-Z0-9_-]/g, '_');

    const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) =>
      safeFileName.toLowerCase().endsWith(ext)
    );
    if (!safeFileName || !hasAllowedExt) {
      return new Response(
        JSON.stringify({ error: 'Invalid file type. Only .pmtiles, .geojson, or .json allowed.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const hfToken = process.env.HF_TOKEN;
    const hfRepo = process.env.HF_DATASET_REPO || 'SuyashBhosale/layerloom-india-gis';
    const targetPath = `${safeCategory}/${safeFileName}`;

    if (!hfToken) {
      return new Response(
        JSON.stringify({
          ok: true,
          mode: 'local-preview',
          message:
            'HF_TOKEN is not configured on the server yet. Layer validated and added to your session.',
          url: `https://huggingface.co/datasets/${hfRepo}/resolve/main/${targetPath}`
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Commit file to Hugging Face Dataset repository via Hub API
    const commitRes = await fetch(
      `https://huggingface.co/api/datasets/${hfRepo}/commit/main`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hfToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          summary: `Contribute layer: ${body.layerName || safeFileName}`,
          files: [
            {
              path: targetPath,
              content: body.contentBase64,
              encoding: 'base64'
            }
          ]
        })
      }
    );

    if (!commitRes.ok) {
      const errText = await commitRes.text();
      return new Response(
        JSON.stringify({ error: `Hugging Face upload failed: ${errText}` }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        mode: 'huggingface',
        message: 'Layer uploaded and saved to Hugging Face database.',
        url: `https://huggingface.co/datasets/${hfRepo}/resolve/main/${targetPath}`
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Upload failed' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
