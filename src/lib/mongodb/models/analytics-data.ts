import mongoose from 'mongoose'

export interface IAnalyticsData extends mongoose.Document {
  userId: string
  propertyId: string
  dateRange: string
  dataType: 'platform_split' | 'llm_platforms' | 'pages' | 'geo' | 'devices'
  conversionEvent?: string
  data: any
  fetchedAt: Date
  createdAt: Date
  updatedAt: Date
}

const AnalyticsDataSchema = new mongoose.Schema<IAnalyticsData>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    propertyId: {
      type: String,
      required: true,
      index: true,
    },
    dateRange: {
      type: String,
      required: true,
      index: true,
    },
    dataType: {
      type: String,
      required: true,
      enum: ['platform_split', 'llm_platforms', 'pages', 'geo', 'devices'],
      index: true,
    },
    conversionEvent: {
      type: String,
      required: false,
      index: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    fetchedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    strict: false, // Allow additional fields
  }
)

// Compound index for efficient queries
AnalyticsDataSchema.index({ userId: 1, propertyId: 1, dateRange: 1, dataType: 1, conversionEvent: 1 })

export default mongoose.models.AnalyticsData || mongoose.model<IAnalyticsData>('AnalyticsData', AnalyticsDataSchema)

