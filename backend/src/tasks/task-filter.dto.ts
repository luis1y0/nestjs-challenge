import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { TaskStatus } from './task.entity';

export class TaskFiltersDto {
  @ApiPropertyOptional() @IsOptional() @IsString()
  title?: string;

  @ApiPropertyOptional({ enum: TaskStatus }) @IsOptional() @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional() @IsOptional() @IsInt()
  assignedUserId?: number;

  @ApiPropertyOptional() @IsOptional() @IsString()
  userName?: string;

  @ApiPropertyOptional() @IsOptional() @IsString()
  userEmail?: string;

  @ApiPropertyOptional({ example: 1 }) @IsOptional()
  page?: number;

  @ApiPropertyOptional({ example: 20 }) @IsOptional()
  pageSize?: number;
}
