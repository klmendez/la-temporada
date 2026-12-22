import { p256 } from '@noble/curves/nist.js'

export function sign(hash, privateKey) {
  return p256.sign(hash, privateKey, { prehash: false }).toCompactRawBytes()
}
