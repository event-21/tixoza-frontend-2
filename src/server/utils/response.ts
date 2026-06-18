import { NextResponse } from "next/server";

export interface SuccessResponseOptions {
  status?: number;
  meta?: Record<string, any>;
}

export interface ErrorResponseOptions {
  status?: number;
  developerError?: any;
}

export class ApiResponse {
  static success(data: any, options: SuccessResponseOptions = {}) {
    const status = options.status || 200;
    const body: Record<string, any> = {
      success: true,
      data,
    };
    if (options.meta) {
      body.meta = options.meta;
    }
    return NextResponse.json(body, { status });
  }

  static error(message: string, options: ErrorResponseOptions = {}) {
    const status = options.status || 500;
    const body: Record<string, any> = {
      success: false,
      message,
      developerError: options.developerError || null,
    };
    return NextResponse.json(body, { status });
  }
}

export default ApiResponse;
