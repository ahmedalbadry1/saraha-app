import { client } from "../../DB/redis.connection.js"

export const set = async ({ key, value, ttl }) => {
  if (typeof value !== "string") {
    value = JSON.stringify(value);
  }
  return await client.set(key, value, { EX: ttl })
}

export const get = async ({ key } = {}) => {
  const value = await client.get(key);
  try {
    return JSON.parse(value);
  } catch (error) {
    return value;
  }
};

export const ttl = async ({ key } = {}) => {
  return await client.ttl(key);
};

export const expire = async ({ key, ttl } = {}) => {
  return await client.expire(key, ttl);
};

export const exists = async ({ key } = {}) => {
  return await client.exists(key);
};

// SCAN instead of KEYS so Redis isn't blocked on big datasets
export const keys = async ({ prefix } = {}) => {
  const found = [];
  for await (const batch of client.scanIterator({ MATCH: `${prefix}*`, COUNT: 100 })) {
    Array.isArray(batch) ? found.push(...batch) : found.push(batch);
  }
  return found;
};

export const del = async ({ keys } = {}) => {
  return await client.del(keys);
};

export const deleteByPrefix = async ({ prefix } = {}) => {
  const matchedKeys = await keys({ prefix });
  if (!matchedKeys.length) return 0;
  return await del({ keys: matchedKeys });
};


export const incrBy = async ({ key, increment = 1 } = {}) => {
  return await client.incrBy(key, increment);
};