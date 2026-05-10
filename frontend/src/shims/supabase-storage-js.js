export class StorageClient {
  constructor() {
    this.from = this.from.bind(this)
    this.listBuckets = this.listBuckets.bind(this)
    this.createBucket = this.createBucket.bind(this)
    this.updateBucket = this.updateBucket.bind(this)
    this.emptyBucket = this.emptyBucket.bind(this)
    this.deleteBucket = this.deleteBucket.bind(this)
  }

  from(bucketName) {
    return {
      bucketName,
      upload: async () => ({ data: null, error: null }),
      download: async () => ({ data: null, error: null }),
      remove: async () => ({ data: null, error: null }),
      list: async () => ({ data: [], error: null }),
      move: async () => ({ data: null, error: null }),
      copy: async () => ({ data: null, error: null }),
      createSignedUrl: async () => ({ data: null, error: null }),
      createSignedUrls: async () => ({ data: [], error: null }),
      createSignedUploadUrl: async () => ({ data: null, error: null }),
      updateSignedUrl: async () => ({ data: null, error: null }),
      getPublicUrl: (path) => ({ data: { publicUrl: path } }),
    }
  }

  async listBuckets() {
    return { data: [], error: null }
  }

  async createBucket() {
    return { data: null, error: null }
  }

  async updateBucket() {
    return { data: null, error: null }
  }

  async emptyBucket() {
    return { data: null, error: null }
  }

  async deleteBucket() {
    return { data: null, error: null }
  }
}

export class StorageError extends Error {}
export class StorageUnknownError extends Error {}
export class StorageApiError extends Error {}
export class StorageVectorsError extends Error {}
export class StorageVectorsApiError extends Error {}
export class StorageVectorsUnknownError extends Error {}

export class StorageVectorsClient {}
export class VectorBucketApi {}
export class VectorDataApi {}
export class VectorIndexApi {}

export const VectorBucketScope = {}
export const VectorIndexScope = {}
export const StorageVectorsErrorCode = {}

export function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function isStorageError(error) {
  return error instanceof StorageError || error instanceof StorageApiError
}

export function isStorageVectorsError(error) {
  return error instanceof StorageVectorsError || error instanceof StorageVectorsApiError
}

export function normalizeToFloat32(value) {
  return value
}

export function resolveFetch(fetchImpl) {
  return fetchImpl ?? globalThis.fetch?.bind(globalThis)
}

export function resolveResponse(response) {
  return response
}

export function validateVectorDimension() {
  return true
}