import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { User, UserRole } from './user.entity';
import { UsersService } from './users.service';
import { ApiBody, ApiQuery } from '@nestjs/swagger';

@Controller('users')
export class UsersController {
    constructor(private usersService: UsersService) { }
    @Post()
    @ApiBody({ type: User })
    createUser(@Body() body: Partial<User>) {
        return this.usersService.create(body);
    }

    @Get()
    @ApiQuery({name: 'name', required: false, type: String})
    @ApiQuery({name: 'email', required: false, type: String})
    @ApiQuery({name: 'role', required: false, enum: UserRole})
    findAll(@Query('name') name?: string, @Query('email') email?: string, @Query('role') role?: string) {
        return this.usersService.findAll({name, email, role});
    }

}
