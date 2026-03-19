import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RaceCalendar } from './entities/race-calendar.entity';
import { RaceHistory } from './entities/race-history.entity';
import { RacesService } from './races.service';
import { RacesController } from './races.controller';

@Module({
  imports: [TypeOrmModule.forFeature([RaceCalendar, RaceHistory])],
  providers: [RacesService],
  controllers: [RacesController],
  exports: [RacesService],
})
export class RacesModule {}
