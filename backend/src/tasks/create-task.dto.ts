import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsNotEmpty, IsOptional, IsString, IsInt } from 'class-validator';
import { TaskStatus } from './task.entity';

export class CreateTaskDto {
  @ApiProperty() @IsString() @IsNotEmpty()
  title: string;

  @ApiPropertyOptional() @IsString() @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: TaskStatus, default: TaskStatus.ACTIVE })
  @IsEnum(TaskStatus) @IsOptional()
  status?: TaskStatus;

  @ApiProperty({ type: [Number], description: 'Assigned user IDs' })
  @IsArray() @IsInt({ each: true })
  userIds: number[];
}
