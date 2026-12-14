import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SystemSettings } from './entities/system-settings.entity.js';
import { SystemController } from './system.controller.js';
import { SystemService } from './system.service.js';

/** Global so the maintenance guard (registered in AppModule) can inject SystemService. */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([SystemSettings])],
  controllers: [SystemController],
  providers: [SystemService],
  exports: [SystemService],
})
export class SystemModule {}
