import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, JoinTable, ManyToMany, UpdateDateColumn } from 'typeorm';
import { User } from '../users/user.entity';

export enum TaskStatus {
  ACTIVE = 'activa',
  DONE = 'terminada',
}


@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column({ nullable: true })
  description?: string;

  @Column({ type: 'enum', enum: TaskStatus, default: TaskStatus.ACTIVE })
  status: TaskStatus;

  @ManyToMany(() => User, user => user.tasks)
  @JoinTable()
  assignees: User[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
