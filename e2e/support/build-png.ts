import { crc32, deflateSync } from 'node:zlib'

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const GRAYSCALE_HEADER_TAIL = [8, 0, 0, 0, 0]
const HEADER_LENGTH = 13
const UINT32_LENGTH = 4
const FILTER_BYTE_LENGTH = 1
const GRAY_LEVEL = 0x99

export function buildPng(width: number, height: number): Buffer {
  const header = Buffer.alloc(HEADER_LENGTH)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, UINT32_LENGTH)
  header.set(GRAYSCALE_HEADER_TAIL, UINT32_LENGTH * 2)
  const row = Buffer.alloc(FILTER_BYTE_LENGTH + width, GRAY_LEVEL)
  row[0] = 0
  const pixels = Buffer.concat(Array.from({ length: height }, () => row))
  return Buffer.concat([
    PNG_SIGNATURE,
    buildChunk('IHDR', header),
    buildChunk('IDAT', deflateSync(pixels)),
    buildChunk('IEND', Buffer.alloc(0)),
  ])
}

function buildChunk(type: string, data: Buffer): Buffer {
  const typedData = Buffer.concat([Buffer.from(type, 'ascii'), data])
  return Buffer.concat([toUint32(data.length), typedData, toUint32(crc32(typedData))])
}

function toUint32(value: number): Buffer {
  const buffer = Buffer.alloc(UINT32_LENGTH)
  buffer.writeUInt32BE(value)
  return buffer
}
