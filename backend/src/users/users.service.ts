import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { User } from './user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isEmail } from 'class-validator';
import { TaskStatus } from '../tasks/task.entity';

@Injectable()
export class UsersService {
    constructor(@InjectRepository(User) private userRepository: Repository<User>) { }

    async create(data: Partial<User>): Promise<User> {
        if (data.id) {
            throw new HttpException('id is not allowed', HttpStatus.BAD_REQUEST);
        }
        if (!isEmail(data.email)) {
            throw new HttpException('email property is not properly formatted', HttpStatus.BAD_REQUEST);
        }
        if (await this.userRepository.existsBy({
            email: data.email,
        })) {
            throw new HttpException('email already exists', HttpStatus.BAD_REQUEST);
        }
        const user = this.userRepository.create(data);
        return this.userRepository.save(user);
    }

    async findAll(filters: {
        name?: string;
        email?: string;
        role?: string;
    }) {
        console.log(this.userRepository.metadata.relations.map(r => r.propertyName));
        const res = await this.userRepository.find({ relations: {tasks: true}, take: 1 });
        console.log(res);
        const query = this.userRepository
            .createQueryBuilder('user')
            .leftJoinAndSelect('user.tasks', 'task');

        if (filters.name) {
            query.andWhere('LOWER(user.name) LIKE LOWER(:name)', {
                name: `%${filters.name}%`,
            });
        }

        if (filters.email) {
            query.andWhere('LOWER(user.email) LIKE LOWER(:email)', {
                email: `%${filters.email}%`,
            });
        }

        if (filters.role) {
            query.andWhere('user.role = :role', { role: filters.role });
        }

        const users = await query.getMany();

        return users.map((user) => {
            const filteredTasks = user.tasks.filter((t) => t.status === TaskStatus.DONE);

            return {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                tasks: filteredTasks
            };
        });
    }

}
