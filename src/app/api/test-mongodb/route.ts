import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'

export async function GET(request: NextRequest) {
  try {
    console.log('Testing MongoDB connection...')
    
    const mongoUri = 'mongodb+srv://tushar:Rankly@cluster0.ecjtsql.mongodb.net/traffic-analytics'
    console.log('MongoDB URI:', mongoUri.replace(/\/\/.*@/, '//***:***@')) // Hide credentials in logs
    
    // Disconnect if already connected
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect()
    }
    
    // Connect to MongoDB with different options
    await mongoose.connect(mongoUri, { 
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      authSource: 'admin',
      retryWrites: true,
      w: 'majority'
    })
    
    console.log('MongoDB connected successfully!')
    
    // Test a simple operation
    const collections = await mongoose.connection.db.listCollections().toArray()
    console.log('Available collections:', collections.map(c => c.name))
    
    // Test gaconnections collection
    const gaconnections = mongoose.connection.db?.collection('gaconnections')
    if (gaconnections) {
      const count = await gaconnections.countDocuments()
      console.log('GA Connections count:', count)
    }
    
    await mongoose.disconnect()
    
    return NextResponse.json({
      success: true,
      message: 'MongoDB connection successful',
      collections: collections.map(c => c.name),
      gaconnections_count: gaconnections ? await gaconnections.countDocuments() : 0
    })
    
  } catch (error) {
    console.error('MongoDB connection error:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      details: error
    }, { status: 500 })
  }
}