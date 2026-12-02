const path = require('node:path')
const { copyFile, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } = require('node:fs/promises')
const { createPrivateKey, createPublicKey, sign } = require('node:crypto')
const { build } = require('esbuild')
const { create } = require('tar')
const manifest = require('./manifest.json')

async function buildRelease() {
  const key = process.env.SINGER_ALIX_PRIVATE_KEY
  if (!key) throw new Error('Set SINGER_ALIX_PRIVATE_KEY to the extension signing key.')
  const privateKey = createPrivateKey(key)
  const publicKey = createPublicKey(privateKey).export({ type: 'spki', format: 'der' }).toString('base64')
  const tag = 'v' + manifest.version
  if (process.env.GITHUB_REF_TYPE === 'tag' && process.env.GITHUB_REF_NAME !== tag) {
    throw new Error('The Git tag must match the manifest version (' + tag + ').')
  }

  const root = await realpath(__dirname)
  const output = path.join(root, 'dist')
  await mkdir(output, { recursive: true })
  if (await realpath(output) !== output) throw new Error('Build output must stay inside this checkout.')
  const staging = await mkdtemp(path.join(output, '.build-'))
  try {
    const payload = path.join(staging, 'payload')
    await mkdir(path.join(payload, 'i18n'), { recursive: true })
    const packageFiles = ['manifest.json', 'README.md', 'LICENSE', 'i18n/zh-cn.json', 'i18n/zh-tw.json', 'i18n/en-us.json']
    await Promise.all(packageFiles.map(file => copyFile(path.join(root, file), path.join(payload, file))))
    await build({
      entryPoints: [path.join(root, 'src/index.cjs')],
      outfile: path.join(payload, 'main.js'),
      bundle: true,
      platform: 'neutral',
      format: 'cjs',
      external: ['any-listen'],
    })
    const archive = path.join(staging, 'ext.tgz')
    await create({ cwd: payload, file: archive, gzip: true, portable: true, noMtime: true }, [...packageFiles, 'main.js'])
    const signature = sign('sha256', await readFile(archive), privateKey).toString('hex')
    await writeFile(path.join(staging, 'sig'), signature + '\n' + publicKey + '\n')

    const filename = manifest.id + '_' + tag + '.alix'
    await create({ cwd: staging, file: path.join(staging, filename), gzip: true, portable: true, noMtime: true }, ['ext.tgz', 'sig'])
    await writeFile(path.join(staging, 'version.json'), JSON.stringify({
      version: manifest.version,
      download_url: manifest.homepage + '/releases/download/' + tag + '/' + filename,
    }, null, 2) + '\n')
    await rename(path.join(staging, filename), path.join(output, filename))
    await rename(path.join(staging, 'version.json'), path.join(output, 'version.json'))
    console.log('Built dist/' + filename + ' and dist/version.json')
  } finally {
    if (path.dirname(await realpath(staging)) !== output) throw new Error('Invalid build staging directory.')
    await rm(staging, { recursive: true, force: true })
  }
}

buildRelease().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
