import { Injectable, NotFoundException } from '@nestjs/common';

import {
  TaskPriority as PrismaTaskPriority,
  TaskStatus as PrismaTaskStatus,
} from '../generated/prisma/client.js';
// import { PrismaService } from '../auth/generated/prisma/prisma.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  // CREATE TASK
  async create(userId: string, dto: CreateTaskDto) {
    return this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status as PrismaTaskStatus | undefined,
        priority: dto.priority as PrismaTaskPriority | undefined,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        userId,
      },
    });
  }

  // GET ALL TASKS
  async findAll(userId: string) {
    return this.prisma.task.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // GET TASK BY ID
  async findOne(id: string, userId: string) {
    const task = await this.prisma.task.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!task) {
      throw new NotFoundException('Task tidak ditemukan');
    }

    return task;
  }

  // UPDATE TASK

  async update(id: string, userId: string, dto: UpdateTaskDto) {
    await this.findOne(id, userId);

    return this.prisma.task.update({
      where: {
        id,
      },
      data: {
        ...dto,
        description:
          dto.description === undefined ? undefined : dto.description,
        status: dto.status as PrismaTaskStatus | undefined,
        priority: dto.priority as PrismaTaskPriority | undefined,
        dueDate:
          dto.dueDate === undefined
            ? undefined
            : dto.dueDate === null
              ? null
              : new Date(dto.dueDate),
      },
    });
  }

  // DELETE TASK
  async remove(id: string, userId: string) {
    await this.findOne(id, userId);

    return this.prisma.task.delete({
      where: {
        id,
      },
    });
  }
}
