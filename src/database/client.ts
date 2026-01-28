import mysql from 'mysql2/promise';
import Redis from 'ioredis';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const dbUrl = process.env.DATABASE_URL || 'mysql://root:root@localhost:3306/gtbot';

function getDbConfigAndName(urlStr: string) {
  try {
    const url = new URL(urlStr);
    const databaseName = url.pathname.substring(1) || 'gtbot';
    
    const config: any = {
      host: url.hostname,
      port: parseInt(url.port) || 3306,
      user: url.username,
      password: url.password,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      multipleStatements: true
    };

    return { config, databaseName };
  } catch (e) {
    return { 
      config: { 
        uri: urlStr, 
        multipleStatements: true 
      }, 
      databaseName: 'gtbot' 
    };
  }
}

const { config, databaseName } = getDbConfigAndName(dbUrl);
export const pool = mysql.createPool(config);

export async function initDB() {
  try {
    await pool.query(`CREATE DATABASE IF NOT EXISTS \`${databaseName}\`;`);
    await pool.query(`USE \`${databaseName}\`;`);
    
    const initSqlPath = path.join(__dirname, 'init.sql');
    if (fs.existsSync(initSqlPath)) {
      const initSql = fs.readFileSync(initSqlPath, 'utf8');
      await pool.query(initSql);
    }
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export const redis = process.env.REDIS_URL 
  ? new Redis(process.env.REDIS_URL)
  : new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: Number(process.env.REDIS_PORT) || 6379,
    });