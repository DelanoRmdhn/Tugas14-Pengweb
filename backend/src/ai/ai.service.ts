import 'dotenv/config';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import Groq from 'groq-sdk';

@Injectable()
export class AiService {
  private groq: Groq;

  constructor() {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      throw new Error('GROQ_API_KEY belum diatur di file .env');
    }

    this.groq = new Groq({
      apiKey,
    });
  }

  async analyzeTask(title: string, description?: string) {
    try {
      const completion = await this.groq.chat.completions.create({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        messages: [
          {
            role: 'system',
            content: `
              Kamu adalah AI assistant untuk aplikasi Task Management.

              Tugasmu adalah menganalisis pekerjaan dan menentukan prioritasnya.

              Gunakan kategori prioritas:
              - LOW: pekerjaan tidak mendesak.
              - MEDIUM: pekerjaan cukup penting.
              - HIGH: pekerjaan sangat penting atau mendesak.

              Berikan hasil dalam format JSON:
              {
                "priority": "LOW | MEDIUM | HIGH",
                "reason": "Alasan penentuan prioritas",
                "recommendation": "Saran pengerjaan task"
              }

              Jangan memberikan teks di luar JSON.
            `,
          },
          {
            role: 'user',
            content: `
              Judul task: ${title}
              Deskripsi task: ${description || 'Tidak ada deskripsi'}
            `,
          },
        ],
        response_format: {
          type: 'json_object',
        },
      });

      const result = completion.choices[0]?.message?.content;

      if (!result) {
        throw new Error('AI tidak memberikan hasil analisis');
      }

      const parsedResult = JSON.parse(result);

      if (
        !['LOW', 'MEDIUM', 'HIGH'].includes(parsedResult.priority) ||
        typeof parsedResult.reason !== 'string' ||
        typeof parsedResult.recommendation !== 'string'
      ) {
        throw new Error('Format hasil analisis AI tidak valid');
      }

      return parsedResult;
    } catch (error) {
      console.error('Groq AI Error:', error);

      throw new InternalServerErrorException(
        'Gagal melakukan analisis task menggunakan AI',
      );
    }
  }
}
