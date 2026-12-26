/* global fetch, AbortSignal */
import process from 'node:process'
import { Buffer } from 'node:buffer'
// Offline provisioning is never part of install, dev, test or build.
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
const pack = {
  sha: '3a622fd89e0216e8bb10c410c007c786baa8a033',
  files: [
    ['merges.txt', 466391, '69503b13f727ba3812b6803e97442a6de05ef5eb'],
    ['mlc-chat-config.json', 2021, 'cf7206379d83793b22ba149cdce7ff4d8ce09f15'],
    ['ndarray-cache.json', 124230, '7b6cf40ab27adaeb2cc70e7586aa784abfe2b972'],
    [
      'params_shard_0.bin',
      33459840,
      '5d5807a95573ed1d72e8c7f2bac2911ba1ad78bb486ab9745693eb51e8b7616c',
    ],
    [
      'params_shard_1.bin',
      33200640,
      '7f6901def1d79db3c3eabca3e271ce7af131d3bec599971b98ad66f3cdbc3729',
    ],
    [
      'params_shard_2.bin',
      33200640,
      'bb2d45b7b35602e0667575de94f750dd1ec5cd5d01a840c2f2fb9bdc553fc66a',
    ],
    [
      'params_shard_3.bin',
      33200640,
      '0f5c419205d2d03508dbd10f937c1508902ae4ea5330a6493b3e2e7ef0df7ed0',
    ],
    [
      'params_shard_4.bin',
      33200640,
      '959bd10c37b9634a077e636be15e59059bea6a9a152de2e7bab81d248d0644e6',
    ],
    [
      'params_shard_5.bin',
      33200640,
      '99c3b1c9ef35f322013e07c607ae9c271e5895138e347a7e60acbbe1645407e8',
    ],
    [
      'params_shard_6.bin',
      4151040,
      '09b74f2ad1f35fcacc6567b6b6b0fc4a69dd6191dd94fad413a252096693c8c2',
    ],
    ['tensor-cache.json', 124230, '7b6cf40ab27adaeb2cc70e7586aa784abfe2b972'],
    ['tokenizer.json', 2104556, 'f922b1797f0c88e71addc8393787831f2477a4bd'],
    ['tokenizer_config.json', 3764, '76b6b266c3d0a53828e0fdd281dd9bb76d0bed78'],
    ['vocab.json', 800662, '0ad5ecc2035b7031b88afb544ee95e2d49baa484'],
  ],
}
const lib = 'SmolLM2-360M-Instruct-q4f16_1_cs1k-webgpu.wasm'
const dest = 'public/offline-ai/resolve/main/'
if (!process.argv.includes('--approve-214MB')) {
  process.stdout.write(
    'Review the Apache-2.0 license and the ~214 MB download in docs/LOCAL_AI.md. Explicit consent flag missing. No download started.\n',
  )
  process.exitCode = 1
} else {
  await mkdir(dest, { recursive: true })
  const base =
    'https://huggingface.co/mlc-ai/SmolLM2-360M-Instruct-q4f16_1-MLC/resolve/' +
    pack.sha +
    '/'
  const library =
    'https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/031aa891fe09882276f106a580f29161fc1968e2/web-llm-models/v0_2_87/base/'
  const files = [
    ...pack.files,
    [lib, 6612452, '568bd15106131c137046a00e899cb820e09ff404'],
  ]
  for (const [name, size, hash] of files) {
    const path = dest + name
    const response = await fetch((name === lib ? library : base) + name, {
      credentials: 'omit',
      signal: AbortSignal.timeout(180000),
    })
    if (!response.ok || !response.body)
      throw Error('Public model file unavailable.')
    const data = Buffer.alloc(size)
    let written = 0
    for await (const part of response.body) {
      if (written + part.length > size)
        throw Error('Unexpected model file size.')
      data.set(part, written)
      written += part.length
    }
    const h = createHash(hash.length === 40 ? 'sha1' : 'sha256')
    if (hash.length === 40) h.update('blob ' + size + '\0')
    if (written !== size || h.update(data).digest('hex') !== hash)
      throw Error('Model package mismatch.')
    await writeFile(path, data, { flag: 'wx' })
    process.stdout.write(name + ' verified\n')
  }
  await writeFile(dest + 'ready.json', JSON.stringify({ revision: pack.sha }), {
    flag: 'wx',
  })
}
