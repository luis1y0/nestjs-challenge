import { Module } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { Task } from './task.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, Task])],
  providers: [TasksService],
  controllers: [TasksController]
})
export class TasksModule {}
