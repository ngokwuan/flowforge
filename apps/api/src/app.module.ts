import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { getLoggerConfig } from './config/logger.config';
import { createObserveModule } from '@nestjs/observe';
import { LoggerModule } from 'nestjs-pino';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { validateEnv } from './common/pipes/env-validation.pipe';
import { HealthController } from './health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { WorkflowsModule } from './workflows/workflows.module';
import { QueueModule } from './queue/queue.module';
import { ExecutionsModule } from './executions/executions.module';
import { NodeTypesModule } from './node-types/node-types.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { CredentialsModule } from './credentials/credentials.module';
import { AiModule } from './ai/ai.module';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

const observeKey = process.env.OBSERVE_APP_KEY;
const observeSecret = process.env.OBSERVE_APP_SECRET;

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
      validate: validateEnv,
    }),
    // Observe chỉ bật khi có đủ khóa (máy dev), tắt trong test và CI.
    ...(observeKey && observeSecret
      ? [
          ObserveModule.forRoot({
            appKey: observeKey,
            appSecret: observeSecret,
            serviceId: 'api',
          }),
        ]
      : []),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: getLoggerConfig,
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    WorkspacesModule,
    WorkflowsModule,
    QueueModule,
    ExecutionsModule,
    NodeTypesModule,
    WebhooksModule,
    CredentialsModule,
    AiModule,
  ],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}
