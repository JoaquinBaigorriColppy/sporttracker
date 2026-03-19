import { Module } from '@nestjs/common';
import { ImportController } from './import.controller';
import { ImportService } from './import.service';
import { RacesModule } from '../races/races.module';

@Module({
  imports: [RacesModule],
  controllers: [ImportController],
  providers: [ImportService],
})
export class ImportModule {}
