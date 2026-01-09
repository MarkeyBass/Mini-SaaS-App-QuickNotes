// Home service: returns a short greeting for the root endpoint.
import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'QuickNotes API is up. See /health, /metrics, /auth, /notes.';
  }
}
