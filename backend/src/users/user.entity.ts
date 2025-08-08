import { Entity, PrimaryGeneratedColumn, Column, OneToMany, ManyToMany } from 'typeorm';
import { Task } from '../tasks/task.entity';
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export enum UserRole {
  MEMBER = 'miembro',
  ADMIN = 'administrador',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @IsEmail()
  @ApiProperty()
  @Column()
  name: string;

  @ApiProperty({
    uniqueItems: true,
    nullable: true,
    required: true
  })
  @Column({ unique: true })
  email: string;

  @ApiProperty({
    enum: UserRole
  })
  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.MEMBER,
  })
  role: UserRole;

  @ManyToMany(() => Task, task => task.assignees)
  tasks: Task[];
}
