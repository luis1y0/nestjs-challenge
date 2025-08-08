import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { Repository, In } from 'typeorm';
import { CreateTaskDto } from './create-task.dto';
import { TaskFiltersDto } from './task-filter.dto';
import { Task } from './task.entity';
import { computeTaskCost } from './tasks-cost';
import { UpdateTaskDto } from './update-task.dto';

@Injectable()
export class TasksService {
    constructor(
        @InjectRepository(Task) private readonly taskRepo: Repository<Task>,
        @InjectRepository(User) private readonly userRepo: Repository<User>,
    ) { }

    async create(dto: CreateTaskDto) {
        const users = await this.userRepo.findBy({ id: In(dto.userIds ?? []) });
        const task = this.taskRepo.create({
            title: dto.title,
            description: dto.description,
            status: dto.status,
            assignees: users,
        });
        return this.taskRepo.save(task);
    }

    async findAll(filters: TaskFiltersDto) {
        const page = Math.max(1, Number(filters.page ?? 1));
        const pageSize = Math.max(1, Math.min(100, Number(filters.pageSize ?? 20)));

        const qb = this.taskRepo
            .createQueryBuilder('t')
            .leftJoinAndSelect('t.assignees', 'u')
            .orderBy('t.createdAt', 'DESC');

        if (filters.title) qb.andWhere('LOWER(t.title) LIKE LOWER(:title)', { title: `%${filters.title}%` });
        if (filters.status) qb.andWhere('t.status = :status', { status: filters.status });
        if (filters.assignedUserId) qb.andWhere('u.id = :uid', { uid: filters.assignedUserId });
        if (filters.userName) qb.andWhere('LOWER(u.name) LIKE LOWER(:uname)', { uname: `%${filters.userName}%` });
        if (filters.userEmail) qb.andWhere('LOWER(u.email) LIKE LOWER(:uemail)', { uemail: `%${filters.userEmail}%` });

        qb.skip((page - 1) * pageSize).take(pageSize);

        console.log('before');
        const [items, total] = await qb.getManyAndCount();
        console.log('after');

        const mapped = items.map(t => ({
            ...t,
            cost: computeTaskCost(t.createdAt, t.updatedAt, t.status as any),
        }));

        return { total, page, pageSize, items: mapped };
    }

    async update(id: number, dto: UpdateTaskDto) {
        const task = await this.taskRepo.findOne({ where: { id }, relations: ['assignees'] });
        if (!task) throw new NotFoundException('Task not found');

        if (dto.userIds) {
            const users = await this.userRepo.findBy({ id: In(dto.userIds) });
            task.assignees = users;
        }
        if (dto.title !== undefined) task.title = dto.title;
        if (dto.description !== undefined) task.description = dto.description;
        if (dto.status !== undefined) task.status = dto.status;

        const saved = await this.taskRepo.save(task);
        return {
            ...saved,
            cost: computeTaskCost(saved.createdAt, saved.updatedAt, saved.status as any),
        };
    }

    async remove(id: number) {
        const r = await this.taskRepo.delete(id);
        if (r.affected === 0) throw new NotFoundException('Task not found');
        return { deleted: true };
    }

    async analytics() {
        const all = await this.taskRepo.find({ relations: ['assignees'] });

        const withCost = all.map(t => ({
            t,
            cost: computeTaskCost(t.createdAt, t.updatedAt, t.status as any),
        }));

        const hourlyRate = 3;

        const byStatus = ['activa', 'terminada'].map(status => {
            const subset = withCost.filter(x => x.t.status === status);
            const count = subset.length;
            const totalCost = Math.round(subset.reduce((s, x) => s + x.cost, 0) * hourlyRate);
            return { status, count, totalCost };
        });

        const userMap = new Map<number, { userId: number; name: string; email: string; sumCost: number; tasks: number }>();
        for (const { t, cost } of withCost) {
            for (const u of t.assignees) {
                const agg = userMap.get(u.id) ?? { userId: u.id, name: u.name, email: u.email, sumCost: 0, tasks: 0 };
                agg.sumCost += cost;
                agg.tasks += 1;
                userMap.set(u.id, agg);
            }
        }
        const topUsers = Array.from(userMap.values())
            .sort((a, b) => b.sumCost - a.sumCost)
            .slice(0, 5)
            .map(x => ({ ...x, sumCost: Math.round(x.sumCost) }));

        return { cost: hourlyRate, byStatus, topUsers };
    }
}
