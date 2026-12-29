import { S3Client } from '@aws-sdk/client-s3'
import { createPresignedPost } from '@aws-sdk/s3-presigned-post'
import { createRemoteJWKSet, jwtVerify } from 'jose'

const BUCKET = 'question-images'
const MAX_BYTES = 5 * 1024 * 1024
const EXTENSIONS = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL))
const endpoint = process.env.AWS_ENDPOINT_URL_S3
const s3 = new S3Client({
  // The host overrides AWS_REGION at runtime, so read the region from the endpoint.
  region: endpoint.match(/\.([a-z]+-[a-z]+-\d)\.aws\./)?.[1] ?? process.env.AWS_REGION,
  endpoint,
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
})

// Anonymous visitors also hold a valid token, so the role has to be checked too.
async function signedInUserId(request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '')
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, jwks)
    return payload.role === 'authenticated' ? payload.sub : null
  } catch {
    return null
  }
}

// Returns a short-lived upload form for one new file in the caller's own folder.
export async function POST(request) {
  const userId = await signedInUserId(request)
  if (!userId) return Response.json({ error: 'Please sign in.' }, { status: 401 })

  const { contentType } = await request.json().catch(() => ({}))
  if (!Object.hasOwn(EXTENSIONS, contentType ?? '')) {
    return Response.json({ error: 'Unsupported file type.' }, { status: 400 })
  }

  const key = `${userId}/${crypto.randomUUID()}.${EXTENSIONS[contentType]}`
  const { url, fields } = await createPresignedPost(s3, {
    Bucket: BUCKET,
    Key: key,
    Fields: { 'Content-Type': contentType },
    Conditions: [
      ['content-length-range', 1, MAX_BYTES],
      ['eq', '$Content-Type', contentType],
    ],
    Expires: 120,
  })
  return Response.json({ url, fields, publicUrl: `${endpoint}/${BUCKET}/${key}` })
}
