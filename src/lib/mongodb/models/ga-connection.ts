import mongoose from 'mongoose'

export interface IGAConnection extends mongoose.Document {
  clientId: mongoose.Types.ObjectId
  userId: string
  email?: string
  code?: string
  googleJwt?: string
  accessToken?: string
  accessTokenType?: string
  accessTokenExpiry?: Date
  refreshToken?: string
  accountId?: string
  propertyId?: string
  accountName?: string
  propertyName?: string
  measurementId?: string
  streamId?: string
  lastDataSyncTime?: Date
  isActive: boolean
  deleted?: boolean
  createdAt?: Date
  updatedAt?: Date
}

const GAConnectionSchema = new mongoose.Schema<IGAConnection>(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      required: false,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    email: String,
    code: String,
    googleJwt: String,
    accessToken: String,
    accessTokenType: String,
    accessTokenExpiry: Date,
    refreshToken: String,
    accountId: String,
    propertyId: String,
    accountName: String,
    propertyName: String,
    measurementId: String,
    streamId: String,
    lastDataSyncTime: Date,
    isActive: {
      type: Boolean,
      default: false,
    },
    deleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
)

// Add compound index for efficient queries
GAConnectionSchema.index({ userId: 1, deleted: 1 })
GAConnectionSchema.index({ userId: 1, isActive: 1, deleted: 1 })

export default mongoose.models.GAConnection ||
  mongoose.model<IGAConnection>('GAConnection', GAConnectionSchema)

