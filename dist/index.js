// src/index.ts
import { join as join5 } from "node:path";

// node_modules/@deepseek-ai/cosmokit/lib/index.js
function isNullable(value) {
  return value === null || value === void 0;
}
function isPlainObject(data) {
  return data && typeof data === "object" && !Array.isArray(data);
}
function filterKeys(object, filter) {
  return Object.fromEntries(Object.entries(object).filter(([key, value]) => filter(key, value)));
}
function mapValues(object, transform) {
  return Object.fromEntries(Object.entries(object).map(([key, value]) => [key, transform(value, key)]));
}
function pick(source, keys, forced) {
  if (!keys) return { ...source };
  const result = {};
  for (const key of keys) if (forced || source[key] !== void 0) result[key] = source[key];
  return result;
}
var write = /* @__PURE__ */ Symbol.for("cosmokit.volatile.write");
function snapshot(value, ancestors = /* @__PURE__ */ new Set()) {
  if (typeof value === "function") throw new TypeError("volatile config cannot contain functions");
  if (value === null || typeof value !== "object") return value;
  if (ancestors.has(value)) throw new TypeError("volatile config cannot contain cycles");
  ancestors.add(value);
  try {
    if (Array.isArray(value)) return Object.freeze(value.map((item) => snapshot(item, ancestors)));
    if (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) throw new TypeError("volatile config objects must be plain objects or arrays");
    return Object.freeze(Object.fromEntries(Object.entries(value).map(([key, item]) => [key, snapshot(item, ancestors)])));
  } finally {
    ancestors.delete(value);
  }
}
function createVolatile(value) {
  let current = snapshot(value);
  return Object.freeze({
    get: () => current,
    [write]: (value2) => {
      current = value2;
    }
  });
}
function isVolatile(value) {
  return typeof value === "object" && value !== null && write in value;
}
function is(type, value) {
  if (arguments.length === 1) return (value2) => is(type, value2);
  return type in globalThis && value instanceof globalThis[type] || Object.prototype.toString.call(value).slice(8, -1) === type;
}
function isArrayBufferLike(value) {
  return is("ArrayBuffer", value) || is("SharedArrayBuffer", value);
}
function isArrayBufferSource(value) {
  return isArrayBufferLike(value) || ArrayBuffer.isView(value);
}
var Binary;
(function(Binary2) {
  Binary2.is = isArrayBufferLike;
  Binary2.isSource = isArrayBufferSource;
  function fromSource(source) {
    if (ArrayBuffer.isView(source)) return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
    else return source;
  }
  Binary2.fromSource = fromSource;
  function toBase64(source) {
    source = fromSource(source);
    if (typeof Buffer !== "undefined") return Buffer.from(source).toString("base64");
    let binary = "";
    const bytes = new Uint8Array(source);
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }
  Binary2.toBase64 = toBase64;
  function fromBase64(source) {
    if (typeof Buffer !== "undefined") return fromSource(Buffer.from(source, "base64"));
    return Uint8Array.from(atob(source), (c) => c.charCodeAt(0));
  }
  Binary2.fromBase64 = fromBase64;
  function toHex(source) {
    source = fromSource(source);
    if (typeof Buffer !== "undefined") return Buffer.from(source).toString("hex");
    return Array.from(new Uint8Array(source), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  Binary2.toHex = toHex;
  function fromHex(source) {
    if (typeof Buffer !== "undefined") return fromSource(Buffer.from(source, "hex"));
    const hex = source.length % 2 === 0 ? source : source.slice(0, source.length - 1);
    const buffer = [];
    for (let i = 0; i < hex.length; i += 2) buffer.push(parseInt(`${hex[i]}${hex[i + 1]}`, 16));
    return Uint8Array.from(buffer).buffer;
  }
  Binary2.fromHex = fromHex;
})(Binary || (Binary = {}));
var base64ToArrayBuffer = Binary.fromBase64;
var arrayBufferToBase64 = Binary.toBase64;
var hexToArrayBuffer = Binary.fromHex;
var arrayBufferToHex = Binary.toHex;
function clone(source, refs = /* @__PURE__ */ new Map()) {
  if (!source || typeof source !== "object") return source;
  if (is("Date", source)) return new Date(source.valueOf());
  if (is("RegExp", source)) return new RegExp(source.source, source.flags);
  if (isArrayBufferLike(source)) return source.slice(0);
  if (ArrayBuffer.isView(source)) return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
  const cached = refs.get(source);
  if (cached) return cached;
  if (Array.isArray(source)) {
    const result2 = [];
    refs.set(source, result2);
    source.forEach((value, index) => {
      result2[index] = Reflect.apply(clone, null, [value, refs]);
    });
    return result2;
  }
  const result = Object.create(Object.getPrototypeOf(source));
  refs.set(source, result);
  for (const key of Reflect.ownKeys(source)) {
    const descriptor = { ...Reflect.getOwnPropertyDescriptor(source, key) };
    if ("value" in descriptor) descriptor.value = Reflect.apply(clone, null, [descriptor.value, refs]);
    Reflect.defineProperty(result, key, descriptor);
  }
  return result;
}
function deepEqual(a, b, strict) {
  const ancestors = /* @__PURE__ */ new Set();
  function compare(a2, b2) {
    if (a2 === b2) return true;
    if (isVolatile(a2) || isVolatile(b2)) return isVolatile(a2) && isVolatile(b2);
    if (!strict && isNullable(a2) && isNullable(b2)) return true;
    if (typeof a2 !== typeof b2 || typeof a2 !== "object" || !a2 || !b2) return false;
    if (ancestors.has(a2)) return false;
    function check(test, then) {
      return test(a2) ? test(b2) ? then(a2, b2) : false : test(b2) ? false : void 0;
    }
    ancestors.add(a2);
    try {
      return check(Array.isArray, (a3, b3) => {
        if (a3.length !== b3.length) return false;
        for (let index = 0; index < a3.length; index++) if (!compare(a3[index], b3[index])) return false;
        return true;
      }) ?? check(is("Date"), (a3, b3) => a3.valueOf() === b3.valueOf()) ?? check(is("URL"), (a3, b3) => a3.href === b3.href) ?? check(is("RegExp"), (a3, b3) => a3.source === b3.source && a3.flags === b3.flags) ?? check(isArrayBufferLike, (a3, b3) => {
        if (a3.byteLength !== b3.byteLength) return false;
        const viewA = new Uint8Array(a3);
        const viewB = new Uint8Array(b3);
        for (let i = 0; i < viewA.length; i++) if (viewA[i] !== viewB[i]) return false;
        return true;
      }) ?? ((!strict || [a2, b2].every((value) => Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) && Object.keys({
        ...a2,
        ...b2
      }).every((key) => compare(a2[key], b2[key])));
    } finally {
      ancestors.delete(a2);
    }
  }
  return compare(a, b);
}
var Time;
(function(Time2) {
  Time2.millisecond = 1;
  Time2.second = 1e3;
  Time2.minute = Time2.second * 60;
  Time2.hour = Time2.minute * 60;
  Time2.day = Time2.hour * 24;
  Time2.week = Time2.day * 7;
  let timezoneOffset = (/* @__PURE__ */ new Date()).getTimezoneOffset();
  function setTimezoneOffset(offset) {
    timezoneOffset = offset;
  }
  Time2.setTimezoneOffset = setTimezoneOffset;
  function getTimezoneOffset() {
    return timezoneOffset;
  }
  Time2.getTimezoneOffset = getTimezoneOffset;
  function getDateNumber(date2 = /* @__PURE__ */ new Date(), offset) {
    if (typeof date2 === "number") date2 = new Date(date2);
    if (offset === void 0) offset = timezoneOffset;
    return Math.floor((date2.valueOf() / Time2.minute - offset) / 1440);
  }
  Time2.getDateNumber = getDateNumber;
  function fromDateNumber(value, offset) {
    const date2 = new Date(value * Time2.day);
    if (offset === void 0) offset = timezoneOffset;
    return new Date(+date2 + offset * Time2.minute);
  }
  Time2.fromDateNumber = fromDateNumber;
  const numeric = /\d+(?:\.\d+)?/.source;
  const timeRegExp = new RegExp(`^${[
    "w(?:eek(?:s)?)?",
    "d(?:ay(?:s)?)?",
    "h(?:our(?:s)?)?",
    "m(?:in(?:ute)?(?:s)?)?",
    "s(?:ec(?:ond)?(?:s)?)?"
  ].map((unit) => `(${numeric}${unit})?`).join("")}$`);
  function parseTime(source) {
    const capture = timeRegExp.exec(source);
    if (!capture) return 0;
    return (parseFloat(capture[1]) * Time2.week || 0) + (parseFloat(capture[2]) * Time2.day || 0) + (parseFloat(capture[3]) * Time2.hour || 0) + (parseFloat(capture[4]) * Time2.minute || 0) + (parseFloat(capture[5]) * Time2.second || 0);
  }
  Time2.parseTime = parseTime;
  function parseDate(date2) {
    const parsed = parseTime(date2);
    if (parsed) date2 = Date.now() + parsed;
    else if (/^\d{1,2}(:\d{1,2}){1,2}$/.test(date2)) date2 = `${(/* @__PURE__ */ new Date()).toLocaleDateString()}-${date2}`;
    else if (/^\d{1,2}-\d{1,2}-\d{1,2}(:\d{1,2}){1,2}$/.test(date2)) date2 = `${(/* @__PURE__ */ new Date()).getFullYear()}-${date2}`;
    return date2 ? new Date(date2) : /* @__PURE__ */ new Date();
  }
  Time2.parseDate = parseDate;
  function format(ms) {
    const abs = Math.abs(ms);
    if (abs >= Time2.day - Time2.hour / 2) return Math.round(ms / Time2.day) + "d";
    else if (abs >= Time2.hour - Time2.minute / 2) return Math.round(ms / Time2.hour) + "h";
    else if (abs >= Time2.minute - Time2.second / 2) return Math.round(ms / Time2.minute) + "m";
    else if (abs >= Time2.second) return Math.round(ms / Time2.second) + "s";
    return ms + "ms";
  }
  Time2.format = format;
  function toDigits(source, length = 2) {
    return source.toString().padStart(length, "0");
  }
  Time2.toDigits = toDigits;
  function template(template2, time = /* @__PURE__ */ new Date()) {
    return template2.replace("yyyy", time.getFullYear().toString()).replace("yy", time.getFullYear().toString().slice(2)).replace("MM", toDigits(time.getMonth() + 1)).replace("dd", toDigits(time.getDate())).replace("hh", toDigits(time.getHours())).replace("mm", toDigits(time.getMinutes())).replace("ss", toDigits(time.getSeconds())).replace("SSS", toDigits(time.getMilliseconds(), 3));
  }
  Time2.template = template;
})(Time || (Time = {}));

// node_modules/@deepseek-ai/schemastery/lib/index.mjs
var kSchema = /* @__PURE__ */ Symbol.for("schemastery");
var kValidationError = /* @__PURE__ */ Symbol.for("ValidationError");
globalThis.__schemastery_index__ ??= 0;
globalThis.__schemastery_refs__ = void 0;
var ValidationError = class extends TypeError {
  options;
  name = "ValidationError";
  constructor(message, options) {
    let prefix = "$";
    for (const segment of options.path || []) if (typeof segment === "string") prefix += "." + segment;
    else if (typeof segment === "number") prefix += "[" + segment + "]";
    else if (typeof segment === "symbol") prefix += `[Symbol(${segment.toString()})]`;
    if (prefix.startsWith(".")) prefix = prefix.slice(1);
    super((prefix === "$" ? "" : `${prefix} `) + message);
    this.options = options;
  }
  static is(error) {
    return !!error?.[kValidationError];
  }
};
Object.defineProperty(ValidationError.prototype, kValidationError, { value: true });
var Schema = function(options) {
  const schema = function(data, options2 = {}) {
    return Schema.resolve(data, schema, options2)[0];
  };
  if (options.refs) {
    const refs = mapValues(options.refs, (options2) => new Schema(options2));
    const getRef = (uid) => refs[uid];
    for (const key in refs) {
      const options2 = refs[key];
      options2.sKey = getRef(options2.sKey);
      options2.inner = getRef(options2.inner);
      options2.list = options2.list && options2.list.map(getRef);
      options2.dict = options2.dict && mapValues(options2.dict, getRef);
    }
    return refs[options.uid];
  }
  Object.assign(schema, options);
  if (typeof schema.callback === "string") try {
    schema.callback = new Function("return " + schema.callback)();
  } catch {
  }
  Object.defineProperty(schema, "uid", { value: globalThis.__schemastery_index__++ });
  Object.setPrototypeOf(schema, Schema.prototype);
  schema.meta ||= {};
  schema.toString = schema.toString.bind(schema);
  return schema;
};
Schema.prototype = Object.create(Function.prototype);
Schema.prototype[kSchema] = true;
Object.defineProperty(Schema.prototype, "~standard", { get() {
  return {
    version: 1,
    vendor: "schemastery",
    validate: (value) => {
      try {
        return { value: Schema.resolve(value, this, {})[0] };
      } catch (error) {
        if (ValidationError.is(error)) return { issues: [{
          message: error.message,
          path: error.options.path
        }] };
        throw error;
      }
    }
  };
} });
Schema.ValidationError = ValidationError;
Schema.prototype.toJSON = function toJSON() {
  if (globalThis.__schemastery_refs__) {
    globalThis.__schemastery_refs__[this.uid] ??= JSON.parse(JSON.stringify({ ...this }));
    return this.uid;
  }
  globalThis.__schemastery_refs__ = { [this.uid]: { ...this } };
  globalThis.__schemastery_refs__[this.uid] = JSON.parse(JSON.stringify({ ...this }));
  const result = {
    uid: this.uid,
    refs: globalThis.__schemastery_refs__
  };
  globalThis.__schemastery_refs__ = void 0;
  return result;
};
Schema.prototype.set = function set(key, value) {
  this.dict[key] = value;
  return this;
};
Schema.prototype.push = function push(value) {
  this.list.push(value);
  return this;
};
function mergeDesc(original, messages) {
  const result = typeof original === "string" ? { "": original } : { ...original };
  for (const locale in messages) {
    const value = messages[locale];
    if (value?.$description || value?.$desc) result[locale] = value.$description || value.$desc;
    else if (typeof value === "string") result[locale] = value;
  }
  return result;
}
function getInner(value) {
  return value?.$value ?? value?.$inner;
}
function extractKeys(data) {
  return filterKeys(data ?? {}, (key) => !key.startsWith("$"));
}
Schema.prototype.i18n = function i18n(messages) {
  const schema = Schema(this);
  const desc = mergeDesc(schema.meta.description, messages);
  if (Object.keys(desc).length) schema.meta.description = desc;
  if (schema.dict) schema.dict = mapValues(schema.dict, (inner, key) => {
    return inner.i18n(mapValues(messages, (data) => getInner(data)?.[key] ?? data?.[key]));
  });
  if (schema.list) schema.list = schema.list.map((inner, index) => {
    return inner.i18n(mapValues(messages, (data = {}) => {
      if (Array.isArray(getInner(data))) return getInner(data)[index];
      if (Array.isArray(data)) return data[index];
      return extractKeys(data);
    }));
  });
  if (schema.inner) schema.inner = schema.inner.i18n(mapValues(messages, (data) => {
    if (getInner(data)) return getInner(data);
    return extractKeys(data);
  }));
  if (schema.sKey) schema.sKey = schema.sKey.i18n(mapValues(messages, (data) => data?.$key));
  return schema;
};
Schema.prototype.extra = function extra(key, value) {
  const schema = Schema(this);
  schema.meta = {
    ...schema.meta,
    [key]: value
  };
  return schema;
};
for (const key of [
  "required",
  "disabled",
  "collapse",
  "hidden",
  "loose"
]) Object.assign(Schema.prototype, { [key](value = true) {
  const schema = Schema(this);
  schema.meta = {
    ...schema.meta,
    [key]: value
  };
  return schema;
} });
Schema.prototype.deprecated = function deprecated() {
  const schema = Schema(this);
  schema.meta.badges ||= [];
  schema.meta.badges.push({
    text: "deprecated",
    type: "danger"
  });
  return schema;
};
Schema.prototype.experimental = function experimental() {
  const schema = Schema(this);
  schema.meta.badges ||= [];
  schema.meta.badges.push({
    text: "experimental",
    type: "warning"
  });
  return schema;
};
Schema.prototype.pattern = function pattern(regexp) {
  const schema = Schema(this);
  const pattern2 = pick(regexp, ["source", "flags"]);
  schema.meta = {
    ...schema.meta,
    pattern: pattern2
  };
  return schema;
};
Schema.prototype.simplify = function simplify(value) {
  if (isVolatile(value)) value = value.get();
  if (deepEqual(value, this.meta.default, this.type === "dict")) return null;
  if (isNullable(value)) return value;
  if (this.type === "object" || this.type === "dict") {
    const result = {};
    for (const key in value) {
      const item = (this.type === "object" ? this.dict[key] : this.inner)?.simplify(value[key]);
      if (this.type === "dict" || !isNullable(item)) result[key] = item;
    }
    if (deepEqual(result, this.meta.default, this.type === "dict")) return null;
    return result;
  } else if (this.type === "array" || this.type === "tuple") {
    const result = [];
    value.forEach((value2, index) => {
      const schema = this.type === "array" ? this.inner : this.list[index];
      const item = schema ? schema.simplify(value2) : value2;
      result.push(item);
    });
    return result;
  } else if (this.type === "intersect") {
    const result = {};
    for (const item of this.list) Object.assign(result, item.simplify(value));
    return result;
  } else if (this.type === "union") for (const schema of this.list) try {
    Schema.resolve(value, schema, {});
    return schema.simplify(value);
  } catch {
  }
  return value;
};
Schema.prototype.toString = function toString(inline) {
  return formatters[this.type]?.(this, inline) ?? `Schema<${this.type}>`;
};
Schema.prototype.role = function role(role, extra2) {
  const schema = Schema(this);
  schema.meta = {
    ...schema.meta,
    role,
    extra: extra2
  };
  return schema;
};
for (const key of [
  "default",
  "link",
  "comment",
  "description",
  "max",
  "min",
  "step"
]) Object.assign(Schema.prototype, { [key](value) {
  const schema = Schema(this);
  schema.meta = {
    ...schema.meta,
    [key]: value
  };
  return schema;
} });
Schema.prototype.volatile = function volatile() {
  if (this.meta.volatile) throw new TypeError("volatile schema is already wrapped");
  return this.extra("volatile", true);
};
var resolvers = {};
var checkedVolatile = /* @__PURE__ */ Symbol("checked-volatile-schema");
function validateVolatileSchema(schema, path = [], blocked = false, seen = /* @__PURE__ */ new Map()) {
  const states = seen.get(schema) ?? /* @__PURE__ */ new Set();
  if (states.has(blocked)) return;
  states.add(blocked);
  seen.set(schema, states);
  if (schema.meta?.volatile && blocked) throw new ValidationError("volatile fields require a fixed object path without an enclosing volatile field", { path });
  const nested = blocked || !!schema.meta?.volatile;
  if (schema.dict) for (const [key, child] of Object.entries(schema.dict)) validateVolatileSchema(child, [...path, key], nested, seen);
  if (schema.sKey) validateVolatileSchema(schema.sKey, [...path, "<key>"], true, seen);
  if (schema.inner && (schema.type !== "lazy" || schema.inner[kSchema])) validateVolatileSchema(schema.inner, [...path, "*"], true, seen);
  if (schema.list) for (let index = 0; index < schema.list.length; index++) validateVolatileSchema(schema.list[index], [...path, String(index)], true, seen);
}
Schema.extend = function extend(type, resolve3) {
  resolvers[type] = resolve3;
};
Schema.resolve = function resolve(data, schema, options = {}, strict = false) {
  if (!schema) return [data];
  if (!options[checkedVolatile]) {
    validateVolatileSchema(schema, options.path);
    options = {
      ...options,
      [checkedVolatile]: true
    };
  }
  if (schema.meta?.volatile) {
    const inner = Schema(schema);
    inner.meta = {
      ...schema.meta,
      volatile: false
    };
    const [value, adapted] = Schema.resolve(data, inner, options, strict);
    try {
      return [createVolatile(value), adapted];
    } catch (error) {
      throw new ValidationError(error instanceof Error ? error.message : String(error), options);
    }
  }
  if (options.ignore?.(data, schema)) return [data];
  if (isNullable(data) && schema.type !== "lazy") {
    if (schema.meta.required) throw new ValidationError(`missing required value`, options);
    let current = schema;
    let fallback = schema.meta.default;
    while (current?.type === "intersect" && isNullable(fallback)) {
      current = current.list[0];
      fallback = current?.meta.default;
    }
    if (isNullable(fallback)) return [data];
    data = clone(fallback);
  }
  const callback = resolvers[schema.type];
  if (!callback) throw new ValidationError(`unsupported type "${schema.type}"`, options);
  try {
    return callback(data, schema, options, strict);
  } catch (error) {
    if (!schema.meta.loose) throw error;
    return [schema.meta.default];
  }
};
Schema.from = function from(source) {
  if (isNullable(source)) return Schema.any();
  else if ([
    "string",
    "number",
    "boolean"
  ].includes(typeof source)) return Schema.const(source).required();
  else if (source[kSchema]) return source;
  else if (typeof source === "function") switch (source) {
    case String:
      return Schema.string().required();
    case Number:
      return Schema.number().required();
    case Boolean:
      return Schema.boolean().required();
    case Function:
      return Schema.function().required();
    default:
      return Schema.is(source).required();
  }
  else throw new TypeError(`cannot infer schema from ${source}`);
};
Schema.lazy = function lazy(builder) {
  const toJSON2 = () => {
    if (!schema.inner[kSchema]) {
      schema.inner = schema.builder();
      schema.inner.meta = {
        ...schema.meta,
        ...schema.inner.meta
      };
    }
    return schema.inner.toJSON();
  };
  const schema = new Schema({
    type: "lazy",
    builder,
    inner: { toJSON: toJSON2 }
  });
  return schema;
};
Schema.natural = function natural() {
  return Schema.number().step(1).min(0);
};
Schema.percent = function percent() {
  return Schema.number().step(0.01).min(0).max(1).role("slider");
};
Schema.date = function date() {
  return Schema.union([Schema.is(Date), Schema.transform(Schema.string().role("datetime"), (value, options) => {
    const date2 = new Date(value);
    if (isNaN(+date2)) throw new ValidationError(`invalid date "${value}"`, options);
    return date2;
  }, true)]);
};
Schema.regExp = function regExp(flag = "") {
  return Schema.union([Schema.is(RegExp), Schema.transform(Schema.string().role("regexp", { flag }), (value, options) => {
    try {
      return new RegExp(value, flag);
    } catch (e) {
      throw new ValidationError(e.message, options);
    }
  }, true)]);
};
Schema.arrayBuffer = function arrayBuffer(encoding) {
  return Schema.union([
    Schema.is(ArrayBuffer),
    Schema.is(SharedArrayBuffer),
    Schema.transform(Schema.any(), (value, options) => {
      if (Binary.isSource(value)) return Binary.fromSource(value);
      throw new ValidationError(`expected ArrayBufferSource but got ${value}`, options);
    }, true),
    ...encoding ? [Schema.transform(Schema.string(), (value, options) => {
      try {
        return encoding === "base64" ? Binary.fromBase64(value) : Binary.fromHex(value);
      } catch (e) {
        throw new ValidationError(e.message, options);
      }
    }, true)] : []
  ]);
};
Schema.extend("lazy", (data, schema, options, strict) => {
  if (!schema.inner[kSchema]) {
    schema.inner = schema.builder();
    schema.inner.meta = {
      ...schema.meta,
      ...schema.inner.meta
    };
    validateVolatileSchema(schema.inner, options.path, true);
  }
  return Schema.resolve(data, schema.inner, options, strict);
});
Schema.extend("any", (data) => {
  return [data];
});
Schema.extend("never", (data, _, options) => {
  throw new ValidationError(`expected nullable but got ${data}`, options);
});
Schema.extend("const", (data, { value }, options) => {
  if (deepEqual(data, value)) return [value];
  throw new ValidationError(`expected ${value} but got ${data}`, options);
});
function checkWithinRange(data, meta, description, options, skipMin = false) {
  const { max = Infinity, min = -Infinity } = meta;
  if (data > max) throw new ValidationError(`expected ${description} <= ${max} but got ${data}`, options);
  if (data < min && !skipMin) throw new ValidationError(`expected ${description} >= ${min} but got ${data}`, options);
}
Schema.extend("string", (data, { meta }, options) => {
  if (typeof data !== "string") throw new ValidationError(`expected string but got ${data}`, options);
  if (meta.pattern) {
    const regexp = new RegExp(meta.pattern.source, meta.pattern.flags);
    if (!regexp.test(data)) throw new ValidationError(`expect string to match regexp ${regexp}`, options);
  }
  checkWithinRange(data.length, meta, "string length", options);
  return [data];
});
function decimalShift(data, digits) {
  const str = data.toString();
  if (str.includes("e")) return data * Math.pow(10, digits);
  const index = str.indexOf(".");
  if (index === -1) return data * Math.pow(10, digits);
  const frac = str.slice(index + 1);
  const integer = str.slice(0, index);
  if (frac.length <= digits) return +(integer + frac.padEnd(digits, "0"));
  return +(integer + frac.slice(0, digits) + "." + frac.slice(digits));
}
function isMultipleOf(data, min, step) {
  step = Math.abs(step);
  if (!/^\d+\.\d+$/.test(step.toString())) return (data - min) % step === 0;
  const index = step.toString().indexOf(".");
  const digits = step.toString().slice(index + 1).length;
  return Math.abs(decimalShift(data, digits) - decimalShift(min, digits)) % decimalShift(step, digits) === 0;
}
Schema.extend("number", (data, { meta }, options) => {
  if (typeof data !== "number") throw new ValidationError(`expected number but got ${data}`, options);
  checkWithinRange(data, meta, "number", options);
  const { step } = meta;
  if (step && !isMultipleOf(data, meta.min ?? 0, step)) throw new ValidationError(`expected number multiple of ${step} but got ${data}`, options);
  return [data];
});
Schema.extend("boolean", (data, _, options) => {
  if (typeof data === "boolean") return [data];
  throw new ValidationError(`expected boolean but got ${data}`, options);
});
Schema.extend("bitset", (data, { bits, meta }, options) => {
  let value = 0, keys = [];
  if (typeof data === "number") {
    value = data;
    for (const key in bits) if (data & bits[key]) keys.push(key);
  } else if (Array.isArray(data)) {
    keys = data;
    for (const key of keys) {
      if (typeof key !== "string") throw new ValidationError(`expected string but got ${key}`, options);
      if (key in bits) value |= bits[key];
    }
  } else throw new ValidationError(`expected number or array but got ${data}`, options);
  if (value === meta.default) return [value];
  return [value, keys];
});
Schema.extend("function", (data, _, options) => {
  if (typeof data === "function") return [data];
  throw new ValidationError(`expected function but got ${data}`, options);
});
Schema.extend("is", (data, { constructor }, options) => {
  if (typeof constructor === "function") {
    if (data instanceof constructor) return [data];
    throw new ValidationError(`expected ${constructor.name} but got ${data}`, options);
  } else {
    if (isNullable(data)) throw new ValidationError(`expected ${constructor} but got ${data}`, options);
    let prototype = Object.getPrototypeOf(data);
    while (prototype) {
      if (prototype.constructor?.name === constructor) return [data];
      prototype = Object.getPrototypeOf(prototype);
    }
    throw new ValidationError(`expected ${constructor} but got ${data}`, options);
  }
});
function property(data, key, schema, options) {
  try {
    const [value, adapted] = Schema.resolve(data[key], schema, {
      ...options,
      path: [...options.path || [], key]
    });
    if (adapted !== void 0) data[key] = adapted;
    return value;
  } catch (e) {
    if (!options?.autofix) throw e;
    delete data[key];
    return schema.meta.volatile ? createVolatile(schema.meta.default) : schema.meta.default;
  }
}
Schema.extend("array", (data, { inner, meta }, options) => {
  if (!Array.isArray(data)) throw new ValidationError(`expected array but got ${data}`, options);
  checkWithinRange(data.length, meta, "array length", options, !isNullable(inner.meta.default));
  return [data.map((_, index) => property(data, index, inner, options))];
});
Schema.extend("dict", (data, { inner, sKey }, options, strict) => {
  if (!isPlainObject(data)) throw new ValidationError(`expected object but got ${data}`, options);
  const result = {};
  for (const key in data) {
    let rKey;
    try {
      rKey = Schema.resolve(key, sKey, options)[0];
    } catch (error) {
      if (strict) continue;
      throw error;
    }
    result[rKey] = property(data, key, inner, options);
    data[rKey] = data[key];
    if (key !== rKey) delete data[key];
  }
  return [result];
});
Schema.extend("tuple", (data, { list }, options, strict) => {
  if (!Array.isArray(data)) throw new ValidationError(`expected array but got ${data}`, options);
  const result = list.map((inner, index) => property(data, index, inner, options));
  if (strict) return [result];
  result.push(...data.slice(list.length));
  return [result];
});
function merge(result, data) {
  for (const key in data) {
    if (key in result) continue;
    result[key] = data[key];
  }
}
Schema.extend("object", (data, { dict }, options, strict) => {
  if (!isPlainObject(data)) throw new ValidationError(`expected object but got ${data}`, options);
  const result = {};
  for (const key in dict) {
    const value = property(data, key, dict[key], options);
    if (!isNullable(value) || key in data) result[key] = value;
  }
  if (!strict) merge(result, data);
  return [result];
});
Schema.extend("union", (data, { list, toString: toString2 }, options, strict) => {
  const messages = [];
  for (const inner of list) try {
    return Schema.resolve(data, inner, options, strict);
  } catch (error) {
    messages.push(error);
  }
  throw new ValidationError(`expected ${toString2()} but got ${JSON.stringify(data)}`, options);
});
Schema.extend("intersect", (data, { list, toString: toString2 }, options, strict) => {
  if (!list.length) return [data];
  let result;
  for (const inner of list) {
    const value = Schema.resolve(data, inner, options, true)[0];
    if (isNullable(value)) continue;
    if (isNullable(result)) result = value;
    else if (typeof result !== typeof value) throw new ValidationError(`expected ${toString2()} but got ${JSON.stringify(data)}`, options);
    else if (typeof value === "object") merge(result ??= {}, value);
    else if (result !== value) throw new ValidationError(`expected ${toString2()} but got ${JSON.stringify(data)}`, options);
  }
  if (!strict && isPlainObject(data)) merge(result, data);
  return [result];
});
Schema.extend("transform", (data, { inner, callback, preserve }, options) => {
  const [result, adapted = data] = Schema.resolve(data, inner, options, true);
  if (preserve) return [callback(result)];
  else return [callback(result), callback(adapted)];
});
var formatters = {};
function defineMethod(name2, keys, format) {
  formatters[name2] = format;
  Object.assign(Schema, { [name2](...args) {
    const schema = new Schema({ type: name2 });
    keys.forEach((key, index) => {
      switch (key) {
        case "sKey":
          schema.sKey = args[index] ?? Schema.string();
          break;
        case "inner":
          schema.inner = Schema.from(args[index]);
          break;
        case "list":
          schema.list = args[index].map(Schema.from);
          break;
        case "dict":
          schema.dict = mapValues(args[index], Schema.from);
          break;
        case "bits":
          schema.bits = {};
          for (const key2 in args[index]) {
            if (typeof args[index][key2] !== "number") continue;
            schema.bits[key2] = args[index][key2];
          }
          break;
        case "callback": {
          const callback = schema.callback = args[index];
          callback["toJSON"] ||= () => callback.toString();
          break;
        }
        case "constructor": {
          const constructor = schema.constructor = args[index];
          if (typeof constructor === "function") constructor["toJSON"] ||= () => constructor["name"];
          break;
        }
        default:
          schema[key] = args[index];
      }
    });
    if (name2 === "object" || name2 === "dict") schema.meta.default = {};
    else if (name2 === "array" || name2 === "tuple") schema.meta.default = [];
    else if (name2 === "bitset") schema.meta.default = 0;
    return schema;
  } });
}
defineMethod("is", ["constructor"], ({ constructor }) => {
  if (typeof constructor === "function") return constructor.name;
  else return constructor;
});
defineMethod("any", [], () => "any");
defineMethod("never", [], () => "never");
defineMethod("const", ["value"], ({ value }) => typeof value === "string" ? JSON.stringify(value) : value);
defineMethod("string", [], () => "string");
defineMethod("number", [], () => "number");
defineMethod("boolean", [], () => "boolean");
defineMethod("bitset", ["bits"], () => "bitset");
defineMethod("function", [], () => "function");
defineMethod("array", ["inner"], ({ inner }) => `${inner.toString(true)}[]`);
defineMethod("dict", ["inner", "sKey"], ({ inner, sKey }) => `{ [key: ${sKey.toString()}]: ${inner.toString()} }`);
defineMethod("tuple", ["list"], ({ list }) => `[${list.map((inner) => inner.toString()).join(", ")}]`);
defineMethod("object", ["dict"], ({ dict }) => {
  if (Object.keys(dict).length === 0) return "{}";
  return `{ ${Object.entries(dict).map(([key, inner]) => {
    return `${key}${inner.meta.required ? "" : "?"}: ${inner.toString()}`;
  }).join(", ")} }`;
});
defineMethod("union", ["list"], ({ list }, inline) => {
  const result = list.map(({ toString: format }) => format()).join(" | ");
  return inline ? `(${result})` : result;
});
defineMethod("intersect", ["list"], ({ list }) => {
  return `${list.map((inner) => inner.toString(true)).join(" & ")}`;
});
defineMethod("transform", [
  "inner",
  "callback",
  "preserve"
], ({ inner }, isInner) => inner.toString(isInner));

// src/config.ts
var Config = Schema.object({
  password: Schema.string().required(),
  distIndex: Schema.string().default(""),
  dataDir: Schema.string().default(""),
  sessionTtl: Schema.natural().default(604800),
  enabled: Schema.boolean().default(true),
  takeOverWebRuntime: Schema.boolean().default(false),
  trustedHosts: Schema.array(String).default([]),
  autoTrustHosts: Schema.boolean().default(true),
  defaultWorkspace: Schema.boolean().default(true),
  workspaceRoot: Schema.string().default(""),
  remoteWebUiCompat: Schema.boolean().default(true),
  remoteWebUiPublicBaseUrl: Schema.string().default(""),
  quietDenials: Schema.boolean().default(true),
  apiBridgeAuth: Schema.boolean().default(true),
  uiRoleGate: Schema.boolean().default(true)
});

// src/state/session.ts
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
var SAVE_DEBOUNCE_MS = 200;
var SessionStore = class {
  constructor(ttlSeconds, filePath) {
    this.ttlSeconds = ttlSeconds;
    this.filePath = filePath;
    if (filePath !== void 0) this.load();
  }
  ttlSeconds;
  filePath;
  store = /* @__PURE__ */ new Map();
  saveTimer;
  saving = Promise.resolve();
  /** Generate a 32-byte random token for `user` with its admin flag. */
  create(user, isAdmin) {
    const token = randomBytes(32).toString("hex");
    const createdAt = Date.now();
    const session = { token, user, isAdmin, createdAt, expiresAt: createdAt + this.ttlSeconds * 1e3 };
    this.store.set(token, session);
    this.scheduleSave();
    return session;
  }
  /** Return the live session for a token, or undefined. */
  verify(token) {
    if (token.length === 0) return void 0;
    const session = this.store.get(token);
    if (session === void 0) return void 0;
    if (Date.now() > session.expiresAt) {
      this.store.delete(token);
      this.scheduleSave();
      return void 0;
    }
    return session;
  }
  /** Remove a session. Revoking an unknown token is a no-op. */
  revoke(token) {
    if (this.store.delete(token)) this.scheduleSave();
  }
  /**
   * Revoke every live session belonging to `user` (user removal or password
   * change). Returns the number of sessions removed.
   */
  revokeAllFor(user) {
    let removed = 0;
    for (const [token, session] of this.store) {
      if (session.user === user) {
        this.store.delete(token);
        removed++;
      }
    }
    if (removed > 0) this.scheduleSave();
    return removed;
  }
  /**
   * Count live (unexpired) sessions per username. Used by the admin user
   * list to report online status; expired entries are swept along the way.
   */
  onlineCounts() {
    const counts = /* @__PURE__ */ new Map();
    const now = Date.now();
    let swept = false;
    for (const [token, session] of this.store) {
      if (now > session.expiresAt) {
        this.store.delete(token);
        swept = true;
        continue;
      }
      counts.set(session.user, (counts.get(session.user) ?? 0) + 1);
    }
    if (swept) this.scheduleSave();
    return counts;
  }
  /** Remove all expired sessions. */
  cleanup() {
    const now = Date.now();
    let swept = false;
    for (const [token, session] of this.store) {
      if (now > session.expiresAt) {
        this.store.delete(token);
        swept = true;
      }
    }
    if (swept) this.scheduleSave();
  }
  /** Force the pending save; resolves when the queued write settled (teardown). */
  async flush() {
    if (this.saveTimer !== void 0) {
      clearTimeout(this.saveTimer);
      this.saveTimer = void 0;
    }
    await this.saving;
    await this.writeNow();
  }
  load() {
    try {
      const raw = readFileSync(this.filePath, "utf8");
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : [];
      const now = Date.now();
      for (const entry of list) {
        if (typeof entry !== "object" || entry === null) continue;
        const s = entry;
        if (typeof s.token !== "string" || typeof s.user !== "string" || typeof s.isAdmin !== "boolean") continue;
        if (typeof s.createdAt !== "number" || typeof s.expiresAt !== "number") continue;
        if (now > s.expiresAt) continue;
        this.store.set(s.token, { token: s.token, user: s.user, isAdmin: s.isAdmin, createdAt: s.createdAt, expiresAt: s.expiresAt });
      }
    } catch {
    }
  }
  scheduleSave() {
    if (this.filePath === void 0 || this.saveTimer !== void 0) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = void 0;
      this.saving = this.writeNow();
    }, SAVE_DEBOUNCE_MS);
  }
  async writeNow() {
    if (this.filePath === void 0) return;
    try {
      await mkdir(dirname(this.filePath), { recursive: true });
      await writeFile(this.filePath, `${JSON.stringify([...this.store.values()])}
`, { encoding: "utf8", mode: 384 });
    } catch {
    }
  }
};

// src/state/users.ts
import { createHash, randomBytes as randomBytes2, scryptSync, timingSafeEqual } from "node:crypto";
var USERNAME_PATTERN = /^(?:[a-zA-Z0-9_-]{1,32}|[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{1,64})$/;
var CREDENTIAL_REF_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;
var KEY_LEN = 64;
function usersCredentialRef(password) {
  const raw = `${password}_USERS`;
  if (CREDENTIAL_REF_PATTERN.test(raw)) return raw;
  const digest = createHash("sha256").update(raw, "utf8").digest("hex").slice(0, 32);
  return `U_${digest}`;
}
var CredentialStorageError = class extends Error {
  name = "CredentialStorageError";
  constructor(message, options) {
    super(message, options);
  }
};
var UsersAlreadyExistError = class extends Error {
  name = "UsersAlreadyExistError";
  constructor() {
    super("users already exist");
  }
};
function hashPassword(password, saltHex) {
  return scryptSync(password, Buffer.from(saltHex, "hex"), KEY_LEN).toString("hex");
}
function constantTimeEqualHex(a, b) {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}
function parseStoredUsers(value) {
  if (value.trim() === "") throw new CredentialStorageError("stored user list is blank");
  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch (cause) {
    throw new CredentialStorageError("stored user list is not valid JSON", { cause });
  }
  if (!Array.isArray(parsed)) throw new CredentialStorageError("stored user list is not an array");
  for (const item of parsed) {
    if (item === null || typeof item !== "object") throw new CredentialStorageError("stored user entry is not an object");
    const record = item;
    if (typeof record.username !== "string" || record.username.length === 0 || typeof record.salt !== "string" || record.salt.length === 0 || typeof record.hash !== "string" || record.hash.length === 0 || typeof record.isAdmin !== "boolean") {
      throw new CredentialStorageError("stored user entry has invalid fields");
    }
  }
  return parsed;
}
var UserStore = class {
  constructor(credentials, ref) {
    this.credentials = credentials;
    this.ref = ref;
  }
  credentials;
  ref;
  /**
   * Serialize all read-modify-write mutations so concurrent requests (two
   * first-time setups, or login `touchLastLogin` overlapping `create` /
   * `setPassword`) never overwrite each other's credential snapshot.
   */
  writeChain = Promise.resolve();
  runExclusive(fn) {
    const run = this.writeChain.then(fn, fn);
    this.writeChain = run.then(() => void 0, () => void 0);
    return run;
  }
  async readRecords() {
    let resolved;
    try {
      resolved = await this.credentials.resolve(this.ref);
    } catch (cause) {
      throw new CredentialStorageError("credential backend read failed", { cause });
    }
    if (resolved === void 0) return [];
    return parseStoredUsers(resolved.value);
  }
  async writeRecords(records) {
    try {
      await this.credentials.set(this.ref, JSON.stringify(records));
    } catch (cause) {
      throw new CredentialStorageError("credential backend write failed", { cause });
    }
  }
  async list() {
    return this.readRecords();
  }
  async isEmpty() {
    return (await this.readRecords()).length === 0;
  }
  async create(username, password, isAdmin) {
    return this.runExclusive(async () => {
      if (!USERNAME_PATTERN.test(username)) throw new Error("invalid username");
      if (password.length === 0) throw new Error("password must not be empty");
      const records = await this.readRecords();
      if (records.some((u) => u.username === username)) throw new Error(`user "${username}" already exists`);
      const salt = randomBytes2(16).toString("hex");
      const record = {
        username,
        salt,
        hash: hashPassword(password, salt),
        isAdmin: records.length === 0 ? true : isAdmin,
        createdAt: Date.now()
      };
      await this.writeRecords([...records, record]);
      return record;
    });
  }
  /**
   * Atomic first-time admin creation. Re-checks emptiness INSIDE the write
   * lock so two concurrent POST /api/auth/setup calls cannot both create an
   * admin (or the second clobber the first). Throws UsersAlreadyExistError
   * when any user already exists and CredentialStorageError on store failure.
   */
  async createFirstAdmin(username, password) {
    return this.runExclusive(async () => {
      if (!USERNAME_PATTERN.test(username)) throw new Error("invalid username");
      if (password.length === 0) throw new Error("password must not be empty");
      const records = await this.readRecords();
      if (records.length !== 0) throw new UsersAlreadyExistError();
      const salt = randomBytes2(16).toString("hex");
      const record = {
        username,
        salt,
        hash: hashPassword(password, salt),
        isAdmin: true,
        createdAt: Date.now()
      };
      await this.writeRecords([record]);
      return record;
    });
  }
  async verify(username, password) {
    const record = (await this.readRecords()).find((u) => u.username === username);
    if (record === void 0) return void 0;
    if (record.disabled === true) return void 0;
    return constantTimeEqualHex(hashPassword(password, record.salt), record.hash) ? record : void 0;
  }
  /**
   * Set or clear the disabled flag for `username`. The caller (admin API)
   * owns the last-enabled-admin guard and session revocation.
   */
  async setDisabled(username, disabled) {
    return this.runExclusive(async () => {
      const records = await this.readRecords();
      const record = records.find((u) => u.username === username);
      if (record === void 0) throw new Error(`unknown user "${username}"`);
      if (disabled) record.disabled = true;
      else delete record.disabled;
      await this.writeRecords(records);
    });
  }
  /**
   * Stamp `lastLoginAt` for a verified login. Best-effort audit field:
   * unknown users are a silent no-op so this can never fail a login.
   */
  async touchLastLogin(username) {
    return this.runExclusive(async () => {
      const records = await this.readRecords();
      const record = records.find((u) => u.username === username);
      if (record === void 0) return;
      record.lastLoginAt = Date.now();
      await this.writeRecords(records);
    });
  }
  async setPassword(username, password) {
    return this.runExclusive(async () => {
      if (password.length === 0) throw new Error("password must not be empty");
      const records = await this.readRecords();
      const record = records.find((u) => u.username === username);
      if (record === void 0) throw new Error(`unknown user "${username}"`);
      record.salt = randomBytes2(16).toString("hex");
      record.hash = hashPassword(password, record.salt);
      await this.writeRecords(records);
    });
  }
  async remove(username) {
    return this.runExclusive(async () => {
      const records = await this.readRecords();
      const next = records.filter((u) => u.username !== username);
      if (next.length === records.length) throw new Error(`unknown user "${username}"`);
      await this.writeRecords(next);
    });
  }
};

// src/state/ownership.ts
import { mkdir as mkdir2, writeFile as writeFile2 } from "node:fs/promises";
import { readFileSync as readFileSync2 } from "node:fs";
import { dirname as dirname2 } from "node:path";
var SAVE_DEBOUNCE_MS2 = 200;
var OwnershipIndex = class {
  constructor(filePath) {
    this.filePath = filePath;
    try {
      const raw = readFileSync2(filePath, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed !== null && typeof parsed === "object") {
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === "string") this.map.set(k, v);
        }
      }
    } catch {
    }
  }
  filePath;
  map = /* @__PURE__ */ new Map();
  saveTimer;
  saving = Promise.resolve();
  record(sessionId, username) {
    this.map.set(sessionId, username);
    this.scheduleSave();
  }
  lookup(sessionId) {
    return this.map.get(sessionId);
  }
  has(sessionId) {
    return this.map.has(sessionId);
  }
  knownUsernames() {
    return new Set(this.map.values());
  }
  /** All recorded [sessionId, username] pairs (snapshot). */
  entries() {
    return [...this.map.entries()];
  }
  /** Force the pending save; resolves when the file write settled. */
  async flush() {
    if (this.saveTimer !== void 0) {
      clearTimeout(this.saveTimer);
      this.saveTimer = void 0;
    }
    await this.saving;
    await this.writeNow();
  }
  scheduleSave() {
    if (this.saveTimer !== void 0) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = void 0;
      this.saving = this.writeNow();
    }, SAVE_DEBOUNCE_MS2);
  }
  async writeNow() {
    try {
      await mkdir2(dirname2(this.filePath), { recursive: true });
      await writeFile2(this.filePath, `${JSON.stringify(Object.fromEntries(this.map))}
`, "utf8");
    } catch {
    }
  }
};

// src/state/hosts.ts
import { mkdir as mkdir3, writeFile as writeFile3 } from "node:fs/promises";
import { readFileSync as readFileSync3 } from "node:fs";
import { dirname as dirname3 } from "node:path";
var SAVE_DEBOUNCE_MS3 = 200;
var MAX_HOST_LENGTH = 255;
function canonicalAuthority(host) {
  let entryUrl;
  try {
    entryUrl = new URL(`http://${host}`);
  } catch {
    return void 0;
  }
  const port = entryUrl.port !== "" ? entryUrl.port : new URL(`https://${host}`).port;
  return port === "" ? entryUrl.hostname : `${entryUrl.hostname}:${port}`;
}
function isBareAuthority(host) {
  const c = canonicalAuthority(host);
  return c !== void 0 && c === host.toLowerCase() && host.length <= MAX_HOST_LENGTH;
}
function isLoopbackCanonical(authority) {
  const hostname = (authority.split(":")[0] ?? "").toLowerCase();
  if (hostname === "localhost") return true;
  if (hostname === "::1") return true;
  if (/^127\./.test(hostname)) return true;
  if (hostname === "0.0.0.0") return true;
  if (/^\[?::1\]?/.test(authority)) return true;
  return false;
}
var TrustedHosts = class {
  constructor(filePath) {
    this.filePath = filePath;
    try {
      const raw = readFileSync3(filePath, "utf8");
      const parsed = JSON.parse(raw);
      const entries = Array.isArray(parsed) ? parsed : parsed !== null && typeof parsed === "object" ? Object.keys(parsed) : [];
      for (const entry of entries) {
        if (typeof entry === "string") {
          const c = canonicalAuthority(entry);
          if (c !== void 0) this.set.add(c);
        }
      }
    } catch {
    }
  }
  filePath;
  set = /* @__PURE__ */ new Set();
  saveTimer;
  /** Tail of a single serialized write queue; writes never overlap. */
  saving = Promise.resolve();
  /** Canonicalize an authority; undefined when not a bare authority. */
  canonicalize(host) {
    return canonicalAuthority(host);
  }
  /** Whether this authority is currently trusted (canonical comparison). */
  has(authority) {
    const c = canonicalAuthority(authority);
    return c !== void 0 && this.set.has(c);
  }
  /**
   * Add one (auto-learned) Host authority, skipping loopback, invalid and
   * non-bare inputs. Returns true when newly recorded. Idempotent.
   */
  learn(host) {
    if (!isBareAuthority(host)) return false;
    const c = canonicalAuthority(host);
    if (isLoopbackCanonical(c)) return false;
    if (this.set.has(c)) return false;
    this.set.add(c);
    this.scheduleSave();
    return true;
  }
  /** Add a validated authority (admin manual add). Returns true when new. */
  add(authority) {
    if (!isBareAuthority(authority)) return false;
    const c = canonicalAuthority(authority);
    if (isLoopbackCanonical(c)) return false;
    if (this.set.has(c)) return false;
    this.set.add(c);
    this.scheduleSave();
    return true;
  }
  /** Remove an authority; returns true when it existed. Idempotent. */
  remove(authority) {
    const c = canonicalAuthority(authority);
    const key = c ?? authority;
    const existed = this.set.delete(key);
    if (existed) this.scheduleSave();
    return existed;
  }
  /** Snapshot of the currently trusted authorities. */
  list() {
    return [...this.set];
  }
  /** Force the pending save; resolves when the queued write settled. */
  async flush() {
    if (this.saveTimer !== void 0) {
      clearTimeout(this.saveTimer);
      this.saveTimer = void 0;
    }
    this.saving = this.saving.then(() => this.writeNow());
    await this.saving;
  }
  scheduleSave() {
    if (this.saveTimer !== void 0) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = void 0;
      this.saving = this.saving.then(() => this.writeNow());
    }, SAVE_DEBOUNCE_MS3);
  }
  async writeNow() {
    try {
      await mkdir3(dirname3(this.filePath), { recursive: true });
      await writeFile3(this.filePath, `${JSON.stringify(this.list())}
`, "utf8");
    } catch {
    }
  }
};

// src/lib/boolean-setting.ts
import { mkdir as mkdir4, writeFile as writeFile4 } from "node:fs/promises";
import { readFileSync as readFileSync4 } from "node:fs";
import { dirname as dirname4 } from "node:path";
var SAVE_DEBOUNCE_MS4 = 200;
var BooleanSetting = class {
  constructor(filePath, initial) {
    this.filePath = filePath;
    this.enabled = initial;
    try {
      const raw = readFileSync4(filePath, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed !== null && typeof parsed === "object" && typeof parsed.enabled === "boolean") {
        this.enabled = parsed.enabled;
      }
    } catch {
    }
  }
  filePath;
  enabled;
  saveTimer;
  /** Tail of a single serialized write queue; writes never overlap. */
  saving = Promise.resolve();
  /** Whether the toggle is currently on. */
  get() {
    return this.enabled;
  }
  /** Set the flag and persist it (best-effort). Returns the new value. */
  set(enabled) {
    this.enabled = enabled;
    this.scheduleSave();
    return this.enabled;
  }
  /** Force the pending save; resolves when the queued write settled. */
  async flush() {
    if (this.saveTimer !== void 0) {
      clearTimeout(this.saveTimer);
      this.saveTimer = void 0;
    }
    this.saving = this.saving.then(() => this.writeNow());
    await this.saving;
  }
  scheduleSave() {
    if (this.saveTimer !== void 0) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = void 0;
      this.saving = this.saving.then(() => this.writeNow());
    }, SAVE_DEBOUNCE_MS4);
  }
  async writeNow() {
    try {
      await mkdir4(dirname4(this.filePath), { recursive: true });
      await writeFile4(this.filePath, `${JSON.stringify({ enabled: this.enabled })}
`, "utf8");
    } catch {
    }
  }
};

// src/state/workspace-setting.ts
var DefaultWorkspaceSetting = class extends BooleanSetting {
};

// src/seam/remote-web-ui-compat.ts
var REMOTE_WEB_UI_NAMESPACE = "remote-web-ui";
var RemoteWebUiCompat = class {
  constructor(deps) {
    this.deps = deps;
  }
  deps;
  /**
   * Apply the compat document to remote-web-ui's settings namespace.
   * @param compatEnabled - when true, mount the host routes and open the pairing
   * gate; when false, restore the pairing requirement only.
   * @param publicBaseUrl - optional public base URL (e.g. `http://host:port`) to
   * write so remote-web-ui's `/api/pair/*` fence trusts the public origin. Only
   * written when compat is on and the value is a non-empty http(s) URL.
   */
  async apply(compatEnabled, publicBaseUrl) {
    const settings = this.deps.getSettings();
    if (settings === void 0) return "skipped";
    let patch;
    if (compatEnabled) {
      patch = { enabled: true, requirePairingForLan: false };
      if (typeof publicBaseUrl === "string" && isHttpUrl(publicBaseUrl)) patch.publicBaseUrl = publicBaseUrl;
    } else {
      patch = { requirePairingForLan: true };
    }
    try {
      await settings.update(REMOTE_WEB_UI_NAMESPACE, patch);
      return "ok";
    } catch (error) {
      if (isUnregisteredNamespace(error)) return "unregistered";
      throw error;
    }
  }
};
function isUnregisteredNamespace(error) {
  const message = String(error instanceof Error ? error.message : error);
  return message.includes("not registered") || message.includes("No configurable plugin entry");
}
function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname !== "";
  } catch {
    return false;
  }
}
async function applyWithRetry(compat, enabled, publicBaseUrl, attempts = 60, delayMs = 250) {
  let last = "unregistered";
  for (let i = 0; i < attempts; i++) {
    let result;
    try {
      result = await compat.apply(enabled, publicBaseUrl);
    } catch {
      result = "unregistered";
    }
    if (result === "ok") return "ok";
    last = result;
    if (i < attempts - 1) await new Promise((resolve3) => setTimeout(resolve3, delayMs));
  }
  return last;
}

// src/seam/gateway.ts
import { readFile as readFile2 } from "node:fs/promises";
import { dirname as dirname5 } from "node:path";

// src/lib/serve-static.ts
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve as resolve2, sep } from "node:path";
var HTML_MIME = "text/html; charset=utf-8";
var MIME = {
  ".html": HTML_MIME,
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  // Launchers require an image Content-Type for the install icons.
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".map": "application/json",
  ".webmanifest": "application/manifest+json",
  // The packed VFS image. Served as its own bytes, never as a Content-Encoding:
  // the worker inflates the body itself, and a transport-level encoding would
  // leave it inflating an already-decoded archive.
  ".gz": "application/gzip"
};
var STATIC_MISS_CODES = /* @__PURE__ */ new Set([
  "ENOENT",
  "EISDIR",
  "ENOTDIR"
]);
async function serveStatic(pathname, res, distRoot, distIndex, authorizeIndex, renderIndex) {
  const target = resolve2(normalize(join(distRoot, pathname)));
  if (target !== distRoot && !target.startsWith(distRoot + sep)) {
    res.writeHead(403);
    res.end();
    return;
  }
  let body;
  let type;
  try {
    if (target === distRoot || target === distIndex) {
      if (!authorizeIndex()) return;
      body = await renderIndex();
      type = HTML_MIME;
    } else {
      body = await readFile(target);
      type = MIME[extname(target)] ?? "application/octet-stream";
    }
  } catch (error) {
    if (!STATIC_MISS_CODES.has(error.code)) throw error;
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { "content-type": type });
  res.end(body);
}

// src/lib/auth.ts
var COOKIE_NAME = "dsh_session";
function extractSessionToken(cookieHeader) {
  if (cookieHeader === void 0) return void 0;
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${COOKIE_NAME}=`)) {
      return trimmed.slice(COOKIE_NAME.length + 1);
    }
  }
  return void 0;
}
function buildCookieHeader(token, ttlSeconds) {
  return `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${String(ttlSeconds)}`;
}
function buildClearCookieHeader() {
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}

// src/lib/api-filter.ts
var WIRE_SURFACE_DSH_VERSION = "0.4.1-alpha.2";
var LEGACY_WIRE_ALIASES = /* @__PURE__ */ new Map([
  ["account.getNotificationContent", "accountNotifications.getNotificationContent"],
  ["account.getNotifications", "accountNotifications.getNotifications"],
  ["account.reportNotificationEvent", "accountNotifications.reportNotificationEvent"],
  ["sidechat.archiveUnused", "sidechat.deleteUnused"]
]);
function canonicalWireMethod(method) {
  return LEGACY_WIRE_ALIASES.get(method) ?? method;
}
var USER_ALLOWED = /* @__PURE__ */ new Set([
  // ── session: the conversation surface ─────────────────────────────────────
  // `page` replaced the old `session.history`; `selectModel` is the per-Session
  // model picker; `control` is the per-session steering stream; `projections`
  // is the timeline projection. 0.2.3-alpha.4 retired `initializeDefaultModel`
  // (the host-wide default is now the admin-only `models.initializeDefaultModel`)
  // and the open-folder trio (now the admin-only `desktopFiles.*`), so none of
  // them is admitted here.
  "session.attachment",
  "session.cancel",
  "session.control",
  "session.create",
  "session.events",
  "session.follow",
  "session.fork",
  "session.list",
  "session.observeEvent",
  "session.observeProjections",
  "session.observeState",
  "session.projections",
  "session.prompt",
  "session.rename",
  "session.searchStream",
  "session.selectModel",
  "session.state",
  "session.updateQueue",
  "session.resumeQueue",
  "session.wait",
  // ── rewind: gone in 0.3.0-rc.1 ────────────────────────────────────────────
  // 0.3.0-alpha.1 shipped `rewind.rewind` (retract a sent message into a
  // replacement Session, guard-checked like `session.fork`). rc.1 deleted the
  // owning package `@deepseek-ai/dsh-client-ui-rewind`, so the method is off
  // the wire entirely; it is classified nowhere and the chat UI's retract
  // control no longer renders. If upstream restores it, add it back here.
  // ── sidechat: fork a side conversation from the caller's own Session ───────
  // 0.2.3-alpha.4: `fork(sessionId)` forks the named source into a child that
  // joins the source's Workspace; the Session id is Gateway-resolved and the
  // dispatch guard ownership-checks it. 0.3.0-alpha.1 added `archiveUnused`;
  // 0.4.1-alpha.2 replaces it with `deleteUnused` ({ sessionId }): the Host
  // permanently deletes a still-unused side conversation addressed by its own
  // Session id. The ownership guard checks that id; the legacy alias above
  // keeps the alpha.1 spelling working.
  "sidechat.deleteUnused",
  "sidechat.fork",
  // ── workspace: the sidebar tree (read + the user's own mutations) ─────────
  // `follow` is the tree snapshot stream (the old `workspace.list`); every
  // mutation carries ids the guard ownership-checks.
  "workspace.archiveSession",
  "workspace.create",
  "workspace.delete",
  "workspace.follow",
  "workspace.insertBefore",
  "workspace.insertSessionBefore",
  "workspace.pinSession",
  "workspace.rename",
  "workspace.unarchiveSession",
  "workspace.unpinSession",
  // 0.4.1-alpha.2: delete the caller's own Session together with its subagents
  // and side conversations. The request carries the root `sessionId`; the
  // dispatch guard checks it before the Host cascades to descendants.
  "workspace.deleteSession",
  // 0.2.3-alpha.4 adds the bulk archive for one Workspace. The guard
  // ownership-checks `workspaceId` (dsh-login records it on `workspace.create`),
  // and workspaces are per-user in this deployment, so this stays user-side.
  "workspace.archiveAllSessions",
  // 0.4.0-alpha.1: existence probe for the caller-supplied folder list the
  // workspace-environment editor shows — no host state is changed and the
  // same directory visibility is already open through `directoryPicker.list`.
  // The write half (`workspace.updateEnvironment`) stays admin-side below.
  "workspace.checkResources",
  // ── goals: per-session goal tracking (renamed from `goal.*`) ──────────────
  "goals.clear",
  "goals.complete",
  "goals.create",
  "goals.edit",
  "goals.get",
  "goals.pause",
  "goals.resume",
  // ── subagents: the caller's own agent subtree ─────────────────────────────
  // 0.2.2-rc.2 renames `interruptByParent` → `interruptByUser` (the human
  // interrupting their own tree; same session scope). 0.2.3-alpha.3 adds
  // `selectModelByUser`, which sets the model of a child Session
  // (`childSessionId`) inside the caller's own agent subtree — the same
  // resource `subagents.prompt` already addresses.
  "subagents.interruptByUser",
  "subagents.selectModelByUser",
  "subagents.prompt",
  // ── agentTeams: the caller's own root session's Team mode ─────────────────
  // 0.2.2-rc.2 adds the single-method namespace: toggling Team tools for the
  // root Session (`agentId: SessionId`, resolved and ownership-checked like
  // `session.*`; descendants are rejected server-side).
  "agentTeams.setEnabled",
  // ── actionCards: user actions on in-chat cards ─────────────────────────────
  // `act` applies one verb to one card of the displayed Session; the Gateway
  // resolves `agent` server-side from the Session id, so it reaches only the
  // caller's own conversation (same trust shape as `terminal.*`).
  "actionCards.act",
  // ── forgePanel: the per-session git worktree / change-request panel ────────
  // Every method below is Session-scoped (first wire arg `sessionId: SessionId`,
  // a resource the Gateway resolves and the remote guard ownership-checks): it
  // inspects the Session's own checkout, follows, reviews or merges the
  // Session's bound change requests (0.2.2-alpha.3 adds the CI-checks read
  // `changeRequestChecks` and the review publisher `submitReview`; 0.2.2-rc.2
  // adds the commit/review/diff-base/reviewer reads, the review writer
  // `changeRequestReviewWrite`, the branch update, rerun-checks, per-file
  // viewed state and worktree cleanup — the same trust shape as the
  // already-admitted `merge`/`markReady`/`submitReview`, since they act on the
  // Session's own code host exactly like merging does),
  // and creates/enters worktrees for that Session — the same
  // trust shape as `terminal.*` (the agent can already run git/shell for the
  // user inside the Session's world). Host-wide secrets are not touched; the
  // sign-in probe reports only the state of the code host of the Session's
  // own checkout.
  //
  // 0.2.3-alpha.1 moves the *global* review controller (every `review*` method,
  // addressed by repository URL with no Session resource) into the same
  // namespace. Those are NOT Session-scoped: they act through the host's forge
  // credentials on whatever pull request the URL names, `reviewMerge` included,
  // so they are classified admin-only below. The four alpha.1 additions kept
  // here (`changesLens`, `extensions`, `revisit`, `worktreeBases`) are
  // Session-scoped reads like their neighbours. `forgePanel.branches` was
  // retired upstream in this release. 0.2.3-alpha.3 adds two Session-scoped
  // writers: `localWrite` (writes a file inside the Session's own checkout
  // with stale/replaced-path guards) and `setAutoMerge` (auto-merge of the
  // change request the Session is bound to, rejected server-side for a CR the
  // Session does not own). The review writes and `hostReadiness` stay
  // admin-only below.
  "forgePanel.changeRequestChecks",
  "forgePanel.changeRequestCommits",
  "forgePanel.changeRequestDiff",
  "forgePanel.changeRequestReview",
  "forgePanel.changeRequestReviewWrite",
  "forgePanel.changeRequestStates",
  "forgePanel.changeRequestText",
  "forgePanel.changeRequestViewed",
  "forgePanel.changesLens",
  "forgePanel.diffBases",
  "forgePanel.dismiss",
  "forgePanel.extensions",
  "forgePanel.follow",
  "forgePanel.localCommits",
  "forgePanel.localDiff",
  "forgePanel.localText",
  "forgePanel.localWrite",
  "forgePanel.markReady",
  "forgePanel.merge",
  "forgePanel.refresh",
  "forgePanel.requestReviews",
  "forgePanel.requestWorktree",
  "forgePanel.restoreWorktree",
  "forgePanel.rerunChecks",
  "forgePanel.reviewerCandidates",
  "forgePanel.revisit",
  "forgePanel.setAutoMerge",
  "forgePanel.setFileViewed",
  "forgePanel.submitReview",
  "forgePanel.track",
  "forgePanel.updateBranch",
  // ── worktreeUi: the extracted per-Session worktree controller (0.4.0-alpha.1) ─
  // Every method is Session-scoped (first wire arg is a Gateway-resolved,
  // guard ownership-checked `sessionId`). These are the worktree half that
  // moved out of `forgePanel` (cancelWorktree, continueInProject,
  // retryWorktree, stopCreation, worktreeBases, worktreeCleanup) plus the
  // follow/revisit/requestWorktree/restoreWorktree set — same trust shape as
  // the Session's own shell/git (`terminal.*`).
  "worktreeUi.cancelWorktree",
  "worktreeUi.continueInProject",
  "worktreeUi.follow",
  "worktreeUi.requestWorktree",
  "worktreeUi.restoreWorktree",
  "worktreeUi.retryWorktree",
  "worktreeUi.revisit",
  "worktreeUi.stopCreation",
  "worktreeUi.worktreeBases",
  "worktreeUi.worktreeCleanup",
  // ── llm: the provider/model catalogs the picker renders ───────────────────
  // (`llm.providers`/`llm.models` never existed on this wire line; these are
  // the real names — discovery is what settings→models failed on in issue #4.)
  "llm.discoverModels",
  "llm.listConfigurableProviders",
  "llm.listProviders",
  // 0.2.3-alpha.4 replaces the removed `session.modelCatalog` with
  // `models.catalog`, a read-only projection of the live provider registry
  // (it also discloses the deployment default, which the picker already shows).
  // The write half, `models.initializeDefaultModel`, changes the host-wide
  // default and is admin-only below.
  "models.catalog",
  // ── skills: the slash-command skill list (`skills.list`) ──────────────────
  "skills.list",
  // ── job: the background job controller ────────────────────────────────────
  "job.follow",
  "job.kill",
  "job.list",
  // ── terminal: the sidebar terminal ────────────────────────────────────────
  // Every method is session-agent-scoped by the Gateway (the `agent` argument
  // is supplied server-side, never by the browser), so it stays inside the
  // caller's own agent subtree — the same trust boundary as `session.prompt`
  // (an agent can already run shell for the user). `list`/`retain` address a
  // session explicitly and are ownership-checked. NOTE: since 0.1.6-alpha.2
  // user terminals run with the execution environment's system-user
  // permissions (no Agent sandbox); a stricter deployment subtracts these
  // (docs/adapt-dsh-0.1.6-alpha.2.md §4).
  // `handBack` (0.3.0-alpha.1) releases a terminal an Agent took over back to
  // the user (`agentId` is Gateway-resolved and the terminal id is
  // ownership-checked, like the rest of the family).
  "terminal.attach",
  "terminal.close",
  "terminal.create",
  "terminal.environment",
  "terminal.handBack",
  "terminal.list",
  "terminal.rename",
  "terminal.retain",
  "terminal.shells",
  "terminal.watch",
  // ── remoteAccess: the client's own grant snapshot stream ──────────────────
  // The gateway always allows it and it answers with only the caller's own
  // grants, so admitting it keeps the mount silent on every page load.
  "remoteAccess.follow",
  // ── Files surface: preview/read/search/edit + Office rendering kit ─────────
  // Each call carries the scoped session identity (workspaceFileScopeId),
  // resolved and ownership-checked by the Gateway. 0.4.1-alpha.2 adds the
  // editor save path `writeBytes`; like `readBytes`/`terminal.*`, its
  // single-file host access can use an absolute path outside the workspace
  // root, so the scope id — not path confinement — is the ownership boundary.
  // 0.2.2-rc.2 renames `officeToPdf` → `officeKit` (same two methods, same
  // `workspaceFileScopeId` scope).
  "workspaceFiles.changes",
  "workspaceFiles.list",
  "workspaceFiles.read",
  "workspaceFiles.readBytes",
  "workspaceFiles.search",
  "workspaceFiles.stat",
  "workspaceFiles.writeBytes",
  "officeKit.generation",
  "officeKit.render",
  // ── speech: per-user dictation preferences + transcription ────────────────
  // `configure` persists the caller's own recognizer settings.
  "speech.cancelPreparation",
  "speech.catalog",
  "speech.configure",
  "speech.follow",
  "speech.prepare",
  "speech.transcribe",
  // ── schedule: the user's own scheduled runs ───────────────────────────────
  // 0.2.2-alpha.3 reshaped the surface: the retired `update`/`delete` pair is
  // folded into `edit` (one call updates or deletes a task), and `create`,
  // `run` (deliver one task now), `view` (read one task) and `deliveryLimits`
  // (the recurrence picker's interval constraint) join the already-admitted
  // `catalog`/`list`/`history` reads. Same trust shape as before: tasks are
  // addressed by id on the Host's shared schedule domain (upstream models no
  // per-task ownership — the pre-existing reads already expose it), and the
  // host-wide sweep `deleteInactive` stays admin-only.
  "schedule.catalog",
  "schedule.create",
  "schedule.deliveryLimits",
  "schedule.edit",
  "schedule.history",
  "schedule.list",
  "schedule.run",
  "schedule.view",
  // ── composer + pickers the GUI calls on ordinary-user pages ───────────────
  // `directoryPicker.*` is the "add workspace" directory chooser
  // (`ui-workspace/src/client/navigation.ts`), i.e. issue #4 symptom 1. It is
  // admitted because the capability class is already open to ordinary users
  // (`terminal.*` runs shell as the same system user), and because the
  // dangerous half — registering the picked directory — stays guarded:
  // `workspace.create` is confined to the caller's sandbox by the workspace
  // mutation guard, so a pick outside it is rejected at that call, not here.
  "commands.execute",
  "commands.list",
  "directoryPicker.createDirectory",
  "directoryPicker.list",
  "directoryPicker.pick",
  // `execHostOption.*` moved admin-only in 0.4.0-alpha.1: its methods now take
  // a host handle, enumerate/connect every configured execution host, and
  // create placeholder Workspaces — see ADMIN_ONLY_METHODS below.
  // ── device directory: the caller's own browser registration (alpha.1) ──────
  // `presence` is the per-connection stream every browser tab opens (its
  // payload is the caller's own `DevicePresence { hostId, recognition }`), and
  // the two `report*` writers stamp browser details and recognition evidence on
  // the calling login's own row. No other device is addressable here; the
  // directory read and sign-out half stays admin-only below.
  "deviceHub.presence",
  "deviceHub.reportBrowserDetails",
  "deviceHub.reportRecognition",
  // ── attachments, references, feedback, telemetry ──────────────────────────
  "fileReferences.list",
  "fileUploads.upload",
  "messageFeedback.delete",
  "messageFeedback.list",
  "messageFeedback.put",
  "sessionFeedback.record",
  "sessionReferenceResolver.candidates",
  // `permissionPresets.set` (0.2.3-alpha.1) switches the approval policy of the
  // caller's own Session through `switchPreset`; `sessionStatus.mark` /
  // `sessionStatus.follow` read and write the per-Session read/unread state
  // (the Gateway resolves `sessionId` and `ctx.remoteAccess.allows` filters the
  // stream), so both stay inside the same per-user scope as `session.*`.
  "permissionPresets.catalog",
  "permissionPresets.set",
  "sessionStatus.follow",
  "sessionStatus.mark",
  "productAnalytics.enabled",
  "productAnalytics.report",
  "productAnalytics.watchPolicy",
  // ── chain-of-thought translation (a per-user reading aid) ─────────────────
  "cotTranslation.limits",
  "cotTranslation.translate",
  // ── pluginRecommendations: the enable-official-plugin card's text ──────────
  // `describe` reads the catalog text behind one logged card; `agent` is
  // Gateway-resolved and the `callId` must name a live card of that Session,
  // so it is session-scoped like `actionCards.act`.
  "pluginRecommendations.describe",
  // ── the agent's ask-the-user dialog ───────────────────────────────────────
  "userQuestions.answer",
  "userQuestions.attachWait",
  "userQuestions.holdTimeout",
  "userQuestions.watchTimeout",
  // ── toolResults: the Session's own tool-result trajectory stream ──────────
  "toolResults.watch",
  // ── deepseek-chat-import: the conversation-archive importer's limits ───────
  // 0.2.2-rc.3 adds the chat-import feature (#8342). `limits` reports the
  // upload constraints the browser checks before posting an exported archive;
  // upstream declares the surface owner-only, and under dsh-login every
  // signed-in browser user is an owner principal, so the read always
  // succeeds — a harmless per-user read, same trust shape as the
  // schedule/session catalog reads. The archive upload itself is an HTTP POST
  // route (`/api/deepseek-chat-import/archive`), not a wire method, so it is
  // outside this registry's scope.
  "deepseekChatImport.limits"
]);
var ADMIN_ONLY_METHODS = /* @__PURE__ */ new Set([
  "account.cancelSignIn",
  "account.getBalance",
  "account.getProfile",
  "account.getState",
  "account.hasRunningAccountTasks",
  "account.signOut",
  "account.startSignIn",
  "account.watch",
  "account.watchExpiry",
  // 0.4.1-alpha.1 moved this trio out of `account`; DeepSeek Platform account
  // notification data remains operator-side (same classification as before).
  "accountNotifications.getNotificationContent",
  "accountNotifications.getNotifications",
  "accountNotifications.reportNotificationEvent",
  "agentPresets.composed",
  "agentPresets.label",
  "agentPresets.list",
  "agentPresets.read",
  "agentPresets.select",
  // ── workspace.updateEnvironment: rewrite a Workspace's raw host folders ────
  // 0.4.0-alpha.1. Addressed by `environmentId`, which the ownership index
  // cannot map to a Workspace (no Session id in the args), so it stays
  // operator-side exactly like the directory choice in `workspace.create`.
  // The read-only existence probe (`workspace.checkResources`) is user-side.
  "workspace.updateEnvironment",
  // ── execHostOption: host-addressed execution-host controls (0.4.0-alpha.1) ─
  // `watchHosts` lists every configured execution host, `connect` opens one,
  // `listDirectories` reads its filesystem, `createWorkspace` writes a
  // placeholder Workspace in its store. No Session scope remains after rc.2
  // retired the session-addressed trio, so the namespace is admin-only.
  "execHostOption.connect",
  "execHostOption.createWorkspace",
  "execHostOption.listDirectories",
  "execHostOption.watchHosts",
  "claudeCodeMods.pressBand",
  "claudeCodeMods.watchBand",
  "credentials.describe",
  "credentials.set",
  "credentials.unset",
  "dynamicCordisRunner.getClientCode",
  "dynamicCordisRunner.inventory",
  "dynamicCordisRunner.invoke",
  "dynamicCordisRunner.reportClientGuardFailure",
  "dynamicCordisRunner.reportRenderFailure",
  "dynamicCordisRunner.resolveInspectQuery",
  "dynamicCordisRunner.resolveRequestRun",
  "dynamicCordisRunner.runHostHalf",
  "dynamicCordisRunner.settleUserRun",
  "dynamicCordisRunner.stopFromPanel",
  "dynamicCordisRunner.syncInspectManifest",
  "dynamicCordisRunner.undefineFromPanel",
  // ── mcpManager: host-wide MCP server lifecycle (0.2.2-rc.2) ────────────────
  // Probe by server name, restart, and watch every managed server's view.
  // MCP servers are instance configuration, so the whole namespace is
  // operator territory (same reasoning as `settings.*`).
  "mcpManager.probe",
  "mcpManager.restart",
  "mcpManager.watch",
  // ── web: the host's search/fetch provider registry (0.2.2-rc.2) ────────────
  // `listProviders` is read-only, but it enumerates the instance's registered
  // web providers — a host configuration view; the selection itself lives in
  // settings, which is already admin-only.
  "web.listProviders",
  "pluginInventory.list",
  "pluginManager.cancelInstall",
  "pluginManager.inspect",
  "pluginManager.installBundle",
  "pluginManager.listBundles",
  "pluginManager.listPlugins",
  "pluginManager.listVersionExemptions",
  "pluginManager.listVersions",
  "pluginManager.readBundleDetail",
  "pluginManager.registries",
  "pluginManager.removeBundle",
  "pluginManager.setBundleEnabled",
  "pluginManager.setPluginEnabled",
  "pluginManager.setVersionExemption",
  "pluginManager.updateBundle",
  "pluginManager.waitForInstall",
  "pluginMarket.listIndexes",
  "pluginMarket.readEntryDetail",
  "pluginMarket.search",
  "pluginMarket.setIndexes",
  "pluginRegistryProbe.fastest",
  // ── cuaAccess: host-native permission and application consent controls ────
  // The whole surface drives the HOST machine (macOS privacy prompts through
  // the native helper, the shared application-consent store, and the
  // host-wide PTC profile edit behind `enablePersistentPtc`), so it stays
  // operator territory even though the client page lives in a Session.
  "cuaAccess.applicationIcons",
  "cuaAccess.applications",
  "cuaAccess.enablePersistentPtc",
  "cuaAccess.openSettings",
  "cuaAccess.ptcConfiguration",
  "cuaAccess.requestPermission",
  "cuaAccess.retryApproval",
  "cuaAccess.revoke",
  "cuaAccess.systemStatus",
  // 0.2.3-alpha.4 adds the host system-input controls:
  // `systemInputConfiguration` reads/writes the machine's input-blocking profile
  // and `setSystemInputBlocked` flips it — host-wide, not Session-scoped.
  "cuaAccess.setSystemInputBlocked",
  "cuaAccess.systemInputConfiguration",
  // 0.3.0-alpha.1 adds three Session-addressed reads: `sessionApps` and
  // `sessionAppIcon` enumerate (and read the icon of) the applications a
  // Session's Agent may use, `previewAvailable` reports whether app preview is
  // supported. They take a `sessionId` the upstream service does not bind to
  // the calling peer, so they stay with the rest of the consent surface.
  "cuaAccess.previewAvailable",
  "cuaAccess.sessionAppIcon",
  "cuaAccess.sessionApps",
  // 0.3.0-rc.2 adds `animationsAvailable`, a host-wide display-preference read
  // (`ui-cua.blockAnimations` in the current profile) that takes no Session; it
  // stays with the host-native cuaAccess controls above.
  "cuaAccess.animationsAvailable",
  // ── appCast: an application window's preview stream (0.3.0-alpha.1) ────────
  // `events(sessionId)` follows the window a Session's Agent selected, captured
  // through the Desktop's shared textures; `dismiss`/`retry` take an AppCastId +
  // visit that upstream binds to no peer. Like `officePreview`, the handle is
  // not tied to the caller, so a non-admin could observe or control another
  // user's application window; the namespace stays admin-side until upstream
  // scopes it per principal.
  "appCast.dismiss",
  "appCast.events",
  "appCast.retry",
  // ── desktopFiles: open/reveal host paths in desktop applications (alpha.4) ─
  // The replacement for the retired session.* open-folder trio. `open` takes a
  // raw host path and the upstream check only verifies that the path maps into
  // the environment's filesystem; it never binds the path to the calling peer.
  // `open` can also launch an application, and `applications` lists the host's
  // installed apps. In a multi-user deployment any signed-in user could
  // therefore open another user's file or launch host programs, so the
  // namespace stays admin-side until upstream scopes it per principal.
  "desktopFiles.applications",
  "desktopFiles.canOpen",
  "desktopFiles.open",
  // ── deviceHub: the host-wide device directory (0.3.0-alpha.1) ──────────────
  // `list` enumerates every device registered on the Host (host UUID included)
  // and `requestLogout` signs out any device by id. Operator territory, even
  // though the caller's own registration stays user-side above.
  "deviceHub.list",
  "deviceHub.requestLogout",
  // ── imConnector: the instance-wide IM bot registry (alpha.4) ───────────────
  // Create/update/remove/watch messaging bots and write their secrets into the
  // Host credentials store; one bot serves every Session on the Host, so this
  // is operator configuration (the Connectors/MCP boundary).
  "imConnector.check",
  "imConnector.create",
  "imConnector.provision",
  "imConnector.removeBot",
  "imConnector.setSecret",
  "imConnector.update",
  "imConnector.watch",
  // ── liveshareShares: the host's share publishing and relay management ──────
  // Upstream declares the whole surface the "Owner-only Remote surface over
  // the share-management operations": publishing Sessions to external viewers
  // through the Liveshare server, the host's relay connection, its owner
  // identity and the share audit trail. That is operator territory in a
  // multi-user deployment (external exposure + host-wide state), so the whole
  // namespace stays admin-side; a future user-scoped subset would need
  // per-share ownership checks dsh-login does not model yet.
  "liveshareShares.addSessions",
  "liveshareShares.audit",
  "liveshareShares.capabilities",
  "liveshareShares.create",
  "liveshareShares.identity",
  "liveshareShares.list",
  "liveshareShares.relay",
  "liveshareShares.reconnect",
  "liveshareShares.removeSessions",
  "liveshareShares.setCapabilities",
  "liveshareShares.setPrimarySession",
  "liveshareShares.setRelay",
  "liveshareShares.stop",
  "liveshareShares.testPublish",
  "liveshareShares.testRelay",
  "liveshareShares.updatePermissions",
  // `deleteInactive` sweeps every ended task across the whole Host domain
  // (no Session scope on the wire), so it is an operator action even though
  // the rest of `schedule.*` is the caller's own surface.
  "schedule.deleteInactive",
  // ── 0.2.3-alpha.1: the global code-host review controller ────────────────
  // The `review*` family is the same forge panel service, but addressed by
  // repository URL with no Session resource: it lists, reads, stages and
  // SUBMITS/MERGES pull requests through the host's own code-host credentials
  // (`reviewMerge`, `reviewRerunChecks`), i.e. it can touch repositories no
  // Session owns. Operator territory, like `liveshareShares.*`.
  "forgePanel.reviewChangeRequest",
  "forgePanel.reviewChecks",
  "forgePanel.reviewCommits",
  "forgePanel.reviewCount",
  "forgePanel.reviewDescription",
  "forgePanel.reviewDiff",
  "forgePanel.reviewLists",
  "forgePanel.reviewMarkReady",
  "forgePanel.reviewMerge",
  "forgePanel.reviewPoll",
  "forgePanel.reviewRefresh",
  "forgePanel.reviewRequestReviews",
  "forgePanel.reviewRerunChecks",
  "forgePanel.reviewReviewerCandidates",
  "forgePanel.reviewSetViewed",
  "forgePanel.reviewStage",
  "forgePanel.reviewSubmit",
  "forgePanel.reviewText",
  "forgePanel.reviewThreadWrite",
  "forgePanel.reviewThreads",
  "forgePanel.reviewUpdateBranch",
  "forgePanel.reviewViewed",
  // 0.2.3-alpha.3 extends the same controller: `reviewActivity` reads a pull
  // request's activity, `reviewComment` posts a comment, `reviewSetAutoMerge`
  // toggles auto-merge — all by repository URL through the host's
  // credentials. `hostReadiness` reports the sign-in state of the operator's
  // configured forge hosts (no Session resource): credential state.
  "forgePanel.hostReadiness",
  "forgePanel.reviewActivity",
  "forgePanel.reviewComment",
  "forgePanel.reviewSetAutoMerge",
  // 0.3.0-alpha.1 adds `providerHosts` (the host's forge provider stream) and
  // `reviewChangeState(id, change)` (a URL-addressed change-state writer) — the
  // same no-Session-resource controller as their neighbours.
  "forgePanel.providerHosts",
  "forgePanel.reviewChangeState",
  // ── connectors: the instance-wide custom MCP server registry (alpha.3) ───
  // `saveServer`/`removeServer`/`setServerEnabled` write the Host's custom
  // connector list and `watchServers` streams it. MCP servers run on the Host
  // for every Session, so the registry is operator configuration — the same
  // boundary as `mcpManager.*`.
  "connectors.removeServer",
  "connectors.saveServer",
  "connectors.setServerEnabled",
  "connectors.watchServers",
  // 0.3.0-alpha.1 adds `importServers` (bulk import into the same registry from
  // settings JSON or an editor's MCP config) and `scanImports` (lists the
  // importable servers found in the host's editor configs).
  "connectors.importServers",
  "connectors.scanImports",
  // ── officePreview + frameForwarding: native document preview (alpha.3) ───
  // `officePreview.open` does resolve a Session-scoped workspace file, but the
  // returned `documentId` is an opaque Host handle later calls do NOT bind to
  // the calling peer upstream: `events` streams every open document's events
  // (making other users' ids learnable) and `paint`/`pagePreview`/`selection`/
  // `values` would then read another user's file. Until upstream scopes the
  // handle per peer this surface stays admin-side; `frameForwarding.*`
  // forwards Desktop shared-texture frames keyed by host-wide receiver ids and
  // travels with it.
  "officePreview.availability",
  "officePreview.command",
  "officePreview.events",
  "officePreview.info",
  "officePreview.input",
  "officePreview.open",
  "officePreview.pagePreview",
  "officePreview.paint",
  "officePreview.part",
  "officePreview.presentation",
  "officePreview.reconnect",
  "officePreview.release",
  "officePreview.retain",
  "officePreview.selection",
  "officePreview.values",
  "officePreview.viewport",
  "frameForwarding.events",
  "frameForwarding.viewport",
  // ── readAloud: Host TTS synthesis (alpha.3) ─────────────────────────────
  // `plan`/`synthesize` cut a finalized assistant message into segments, but
  // the audio is synthesized by the Host's configured TTS provider and billed
  // to the operator; upstream declares the whole namespace owner-only.
  "readAloud.configure",
  "readAloud.follow",
  "readAloud.plan",
  "readAloud.sample",
  "readAloud.synthesize",
  // ── connectorAccounts: host connector credentials (0.2.3-alpha.1) ────────
  // Start/cancel/watch the sign-in flows of the host's configured connectors
  // (code host, cloud storage, …); the tokens belong to the instance, not to a
  // browser user.
  "connectorAccounts.cancel",
  "connectorAccounts.start",
  "connectorAccounts.watch",
  // ── remoteConnection: host network pairing (0.2.3-alpha.1) ───────────────
  // Pairing requests, QR/login URLs and connection status of the Host's
  // remote-access service: exposing the host to other devices is operator
  // territory (the same boundary `liveshareShares.*` sits behind).
  "remoteConnection.cancel",
  "remoteConnection.create",
  "remoteConnection.decidePairing",
  "remoteConnection.loginUrl",
  "remoteConnection.pairingRequests",
  "remoteConnection.status",
  // ── pluginEvents: the host plugin-graph stream (0.2.3-alpha.1) ───────────
  // `follow` streams every plugin-graph/rebuild event of the instance (the
  // client-hmr surface). In a multi-user deployment the boot manifest is what
  // dsh-login's whole-UI role gate filters, so handing non-admins the live
  // graph would let them re-activate bundles the gate omits; admin-only.
  "pluginEvents.follow",
  // ── models: the host-wide default model (alpha.4) ──────────────────────────
  // `initializeDefaultModel` saves `agentDefaultModel` (the selection every
  // unconfigured Session inherits) after account login. Alpha.3 exposed the
  // same operation as `session.initializeDefaultModel`, which ordinary users
  // could reach; the rename plus this classification closes that leak.
  "models.initializeDefaultModel",
  // ── sessionAutoResume: host-wide interrupted-Session recovery (alpha.4) ────
  // `watch` streams every interrupted Session on the Host (ids and titles) and
  // `decide` resumes or dismisses any one of them by id; upstream models no
  // per-peer scope here, so admitting it would leak other users' Sessions.
  "sessionAutoResume.decide",
  "sessionAutoResume.watch",
  "settings.describe",
  "settings.mutate",
  "settings.openSettingsDocument",
  "settings.replace",
  "settings.update"
]);
var HOST_INTERNAL_METHODS = /* @__PURE__ */ new Set([
  "workspace.initializeDefault"
]);
var WIRE_SURFACE = /* @__PURE__ */ new Set([
  ...USER_ALLOWED,
  ...ADMIN_ONLY_METHODS,
  ...HOST_INTERNAL_METHODS
]);
function classifyWireMethod(method) {
  const canonical = canonicalWireMethod(method);
  if (USER_ALLOWED.has(canonical)) return "user";
  if (ADMIN_ONLY_METHODS.has(canonical)) return "admin";
  if (HOST_INTERNAL_METHODS.has(canonical)) return "host-internal";
  return "unknown";
}
function isKnownWireMethod(method) {
  return WIRE_SURFACE.has(canonicalWireMethod(method));
}

// src/policy/capabilities.ts
function userAllowedMethods() {
  return [...USER_ALLOWED];
}
var USER_DOMAINS = [
  ...new Set([...USER_ALLOWED].map((method) => method.slice(0, method.indexOf("."))))
].sort();
var ADMIN_ONLY_UI_PLUGINS = [
  "@linxin666/dsh-client-ui-plugin-manager",
  "@linxin666/dsh-client-ui-skill-explorer",
  "@linxin666/dsh-client-ui-skin-center",
  "@linxin666/dsh-client-ui-market",
  "@linxin666/dsh-client-ui-git-graph",
  "@linxin666/dsh-client-ui-community-plugins",
  "@linxin666/dsh-client-ui-web-ui-settings",
  "@linxin666/dsh-client-ui-aionui-panel",
  "@linxin666/dsh-client-ui-task-board",
  "@linxin666/dsh-desktop-launcher",
  "@linxin666/dsh-doctor",
  "@linxin666/dsh-pet",
  "@linxin666/dsh-ssh",
  "@linxin666/dsh-perf",
  "@linxin666/dsh-liangshen"
];
var CORE_UI_PLUGINS = [
  "@islibaodong/dsh-login"
];
function deriveCapabilities(user) {
  if (user.isAdmin) {
    return {
      methods: userAllowedMethods().concat(adminOnlyMethods()),
      domains: allDomains(),
      uiPlugins: CORE_UI_PLUGINS.concat(allUiPlugins())
    };
  }
  return {
    methods: userAllowedMethods(),
    domains: [...USER_DOMAINS],
    uiPlugins: [...CORE_UI_PLUGINS]
  };
}
function adminOnlyMethods() {
  return [...ADMIN_ONLY_METHODS];
}
function allDomains() {
  const admin = [...new Set([...ADMIN_ONLY_METHODS].map((m) => m.slice(0, m.indexOf("."))))];
  return [.../* @__PURE__ */ new Set([...USER_DOMAINS, ...admin])].sort();
}
function allUiPlugins() {
  return [...CORE_UI_PLUGINS, ...ADMIN_ONLY_UI_PLUGINS];
}

// src/policy/ui-gate.ts
var BOOT_MARKER = '<script>globalThis["__DSH_BOOT__"] = ';
var DENIED_IDS = new Set(ADMIN_ONLY_UI_PLUGINS);
function filterBootGraph(graph) {
  if (typeof graph !== "object" || graph === null) return null;
  const shape = graph;
  if (typeof shape.rev !== "string" || !Array.isArray(shape.entries) || !Array.isArray(shape.batches)) {
    return null;
  }
  const kept = [];
  const removed = /* @__PURE__ */ new Set();
  for (const row of shape.entries) {
    if (typeof row !== "object" || row === null) return null;
    const entry = row;
    if (typeof entry.id !== "string") return null;
    if (DENIED_IDS.has(entry.id)) {
      removed.add(entry.id);
      continue;
    }
    kept.push(row);
  }
  const batches = [];
  for (const row of shape.batches) {
    if (typeof row !== "object" || row === null) return null;
    const batch = row;
    if (!Array.isArray(batch.entries) || batch.entries.some((id) => typeof id !== "string")) return null;
  }
  if (removed.size === 0) return graph;
  for (const row of kept) {
    for (const field of ["inject", "external"]) {
      const value = row[field];
      if (value === void 0) continue;
      if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) return null;
      if (value.some((item) => removed.has(item) || removed.has(stripClient(item)))) return null;
    }
  }
  for (const row of shape.batches) {
    const batch = row;
    const remaining = batch.entries.filter((id) => typeof id === "string" && !removed.has(id));
    if (remaining.length === 0) continue;
    batches.push(
      remaining.length === batch.entries.length ? row : { ...row, entries: remaining }
    );
  }
  return { ...graph, entries: kept, batches };
}
function stripClient(spec) {
  return spec.endsWith("/client") ? spec.slice(0, -"/client".length) : spec;
}
function applyUiGate(html) {
  const start = html.indexOf(BOOT_MARKER);
  if (start === -1) return html;
  const jsonStart = start + BOOT_MARKER.length;
  const end = html.indexOf("</script>", jsonStart);
  if (end === -1) return html;
  const raw = html.slice(jsonStart, end);
  let graph;
  try {
    graph = JSON.parse(raw);
  } catch {
    return html;
  }
  const filtered = filterBootGraph(graph);
  if (filtered === null) return html;
  const rebuilt = JSON.stringify(filtered).replaceAll("<", "\\u003c");
  return `${html.slice(0, jsonStart)}${rebuilt}${html.slice(end)}`;
}

// src/seam/gateway.ts
function indexRenderer(ctx, distIndex) {
  return async (peer) => {
    const body = await readFile2(distIndex, "utf8");
    const webServer = ctx.webServer;
    const render = webServer.renderIndex ?? webServer.applyIndexTaps?.bind(webServer);
    if (typeof render !== "function") return body;
    const pagePeer = peer ?? { principal: { kind: "owner" } };
    return render.call(webServer, body, pagePeer);
  };
}
function createCaptureResponse() {
  const headers = {};
  let status = 0;
  const capture = {
    get status() {
      return status;
    },
    get headers() {
      return headers;
    },
    writeHead(code, writeHeaders) {
      status = code;
      if (writeHeaders !== void 0) {
        for (const [name2, value] of Object.entries(writeHeaders)) {
          headers[name2.toLowerCase()] = value;
        }
      }
    },
    setHeader(name2, value) {
      headers[name2.toLowerCase()] = value;
    },
    end(..._) {
    }
  };
  return capture;
}
function mintCoreCookie(connection, launchToken, req) {
  const synthesized = {
    method: "GET",
    url: `/?token=${encodeURIComponent(launchToken)}`,
    headers: req.headers
  };
  const capture = createCaptureResponse();
  try {
    connection.authorizeIndex(synthesized, capture);
  } catch {
    return void 0;
  }
  const cookie = capture.headers["set-cookie"];
  return typeof cookie === "string" || Array.isArray(cookie) ? cookie : void 0;
}
function createAuthorizeIndex(ctx) {
  return (req, res) => {
    const connection = ctx.get("connection");
    if (connection === void 0) return true;
    if (hasAuthenticationRegistry(connection)) return true;
    if (typeof connection.authorizeIndex !== "function") return true;
    const auth = connection.browserAuth ?? connection;
    const secure = ctx.webServer?.protocol === "https:";
    const hasTokenParam = req.url !== void 0 && /[?&]token=/.test(req.url);
    if (!hasTokenParam && typeof auth.isAuthenticated === "function" && !auth.isAuthenticated(req, secure) && typeof auth.launchToken === "string" && auth.launchToken.length > 0) {
      const minted = mintCoreCookie(connection, auth.launchToken, req);
      if (minted !== void 0) {
        res.setHeader("set-cookie", minted);
        return true;
      }
    }
    return connection.authorizeIndex(req, res);
  };
}
function createGatewayHandler(ctx, config, store, identity) {
  const distRoot = dirname5(config.distIndex);
  const renderIndex = indexRenderer(ctx, config.distIndex);
  const authorizeIndex = createAuthorizeIndex(ctx);
  return async (req, res, admitted) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405);
      res.end();
      return;
    }
    const token = extractSessionToken(req.headers.cookie);
    const session = token === void 0 ? void 0 : store.verify(token);
    if (session === void 0) {
      res.writeHead(302, { Location: "/login" });
      res.end();
      return;
    }
    store.cleanup();
    const rawPath = new URL(req.url ?? "/", "http://x").pathname;
    const pagePeer = admitted ?? (token === void 0 ? void 0 : identity?.peerForSession(token, { username: session.user, isAdmin: session.isAdmin }));
    const render = config.uiRoleGate && !session.isAdmin ? async () => applyUiGate(await renderIndex(pagePeer)) : async () => renderIndex(pagePeer);
    await serveStatic(
      decodeURIComponent(rawPath),
      res,
      distRoot,
      config.distIndex,
      () => authorizeIndex(req, res),
      render
    );
  };
}
function hasAuthenticationRegistry(connection) {
  try {
    return connection.authentication !== void 0;
  } catch {
    return false;
  }
}

// src/seam/root-route.ts
function isDelegatedPath(pathname) {
  if (pathname === "/api" || pathname.startsWith("/api/")) return true;
  if (pathname === "/login" || pathname === "/logout" || pathname === "/connect") return true;
  return false;
}
function isAssetLike(pathname) {
  const lower = pathname.toLowerCase();
  for (const prefix of ["/assets/", "/plugins/", "/node_modules/", "/@vite/", "/@fs/", "/@id/", "/.well-known/"]) {
    if (lower.startsWith(prefix)) return true;
  }
  const last = lower.slice(lower.lastIndexOf("/") + 1);
  const dot = last.lastIndexOf(".");
  if (dot <= 0) return false;
  return last.slice(dot) !== ".html";
}
var SKIPPED_RESPONSE_HEADERS = /* @__PURE__ */ new Set(["connection", "transfer-encoding", "content-length", "keep-alive"]);
async function writeFetchResponse(request, response, native, gateUi) {
  native.headers.forEach((value, key) => {
    if (!SKIPPED_RESPONSE_HEADERS.has(key.toLowerCase())) response.setHeader(key, value);
  });
  const isHead = request.method === "HEAD";
  const contentType = native.headers.get("content-type") ?? "";
  let body;
  if (!isHead) {
    body = await native.text();
    if (gateUi && contentType.includes("text/html")) body = applyUiGate(body);
  }
  response.writeHead(native.status);
  response.end(body);
}
function createPageGateListener(deps) {
  return async (request, response, next) => {
    const safeNext = async () => {
      try {
        await next();
      } catch {
      }
    };
    try {
      if (new URL(request.url ?? "/", "http://dsh.invalid").pathname === "/open-in-app/open") {
        const token2 = extractSessionToken(request.headers.cookie);
        const session2 = token2 === void 0 ? void 0 : deps.store.verify(token2);
        if (session2 !== void 0 && !session2.isAdmin) {
          response.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
          response.end("forbidden");
          return;
        }
      }
      if (request.method !== "GET" && request.method !== "HEAD") {
        await safeNext();
        return;
      }
      const url = new URL(request.url ?? "/", "http://dsh.invalid");
      const pathname = url.pathname;
      if (isDelegatedPath(pathname) || url.searchParams.get("token") !== null || isAssetLike(pathname)) {
        await safeNext();
        return;
      }
      const token = extractSessionToken(request.headers.cookie);
      const session = token === void 0 ? void 0 : deps.store.verify(token);
      if (session === void 0 || token === void 0) {
        response.writeHead(302, { Location: "/login", "Cache-Control": "no-store" });
        response.end();
        return;
      }
      const isRootLike = pathname === "/" || pathname === "/index.html";
      if (!isRootLike) {
        await safeNext();
        return;
      }
      if (typeof deps.webServer?.readResource === "function") {
        let pagePeer;
        try {
          pagePeer = deps.identity.peerForSession(token, { username: session.user, isAdmin: session.isAdmin });
        } catch {
          pagePeer = void 0;
        }
        if (pagePeer !== void 0) {
          const nativeResponse = await readNativeIndex(deps, request, url, pagePeer);
          if (nativeResponse !== void 0 && nativeResponse.status === 200) {
            await writeFetchResponse(request, response, nativeResponse, deps.config.uiRoleGate && !session.isAdmin);
            return;
          }
        }
      }
      if (deps.config.distIndex !== "") {
        try {
          await deps.gatewayHandler(request, response);
          return;
        } catch {
          if (!response.writableEnded) await safeNext();
          return;
        }
      }
      await safeNext();
    } catch (error) {
      try {
        deps.logger?.warn?.(`dsh-login: page gate degraded to native dispatch: ${String(error)}`);
      } catch {
      }
      if (!response.writableEnded) await safeNext();
    }
  };
}
async function readNativeIndex(deps, request, url, pagePeer) {
  try {
    const headers = new Headers();
    for (const [name2, value] of Object.entries(request.headers)) {
      for (const item of typeof value === "string" ? [value] : value ?? []) headers.append(name2, item);
    }
    const target = new URL("/index.html", url.origin);
    return await deps.webServer.readResource(new Request(target, { method: request.method ?? "GET", headers }), pagePeer);
  } catch {
    return void 0;
  }
}

// src/policy/remote-guard.ts
var ADMIN_ONLY_NAMESPACES = /* @__PURE__ */ new Set([
  "credentials",
  "settings",
  "agentPresets",
  // DSH 0.1.6-alpha.2: the native plugin manager installs, enables, disables,
  // and removes profile bundles — never reachable by an ordinary user.
  "pluginManager",
  // DSH 0.1.7-alpha.2: the account controller (`namespace: 'account'`) drives
  // the process-wide upstream DeepSeek Platform grant — startSignIn/signOut/
  // cancelSignIn rebind or revoke THE instance's account — and even the read
  // projections (getState/getProfile/getBalance) expose the operator's
  // profile and recharge-wallet balance. Entire namespace is admin-only;
  // ordinary users are denied by default (absent from USER_ALLOWED), this is
  // defense-in-depth, and capabilities.ts mirrors it in the two-segment deny
  // list and the quiet-deny set.
  "account",
  // DSH 0.2.1-alpha.4: the plugin market (`namespace: 'pluginMarket'`) reads
  // and WRITES the instance-wide market index list — `setIndexes` reconfigures
  // which registries every install resolves against — and the same posture as
  // pluginManager applies. Ordinary users are denied by default (absent from
  // USER_ALLOWED), this is defense-in-depth, and capabilities.ts mirrors it in
  // the two-segment deny list and the quiet-deny set.
  "pluginMarket",
  // DSH 0.2.1-rc.2 (dsh-login 0.3.6, issue #4): namespaces the real wire
  // registry carries that the pre-rename allow-list never mentioned. Their
  // methods are admin-only by construction (and already absent from
  // USER_ALLOWED); listing the namespaces keeps this seam explicit so a future
  // USER_ALLOWED edit cannot quietly open host-side code execution
  // (`dynamicCordisRunner` runs plugin code on the host, `claudeCodeMods`
  // toggles host integrations, `pluginInventory` enumerates the host plugin
  // tree, `pluginRegistryProbe` is the plugin manager's probe).
  "pluginInventory",
  "pluginRegistryProbe",
  "dynamicCordisRunner",
  "claudeCodeMods"
]);
var GUARDED_ID_FIELDS = [
  "sessionId",
  "sessionIds",
  "parentSessionId",
  "parentSessionIds",
  "childSessionId",
  "childSessionIds",
  "agentId",
  "workspaceId",
  "beforeSessionId",
  // DSH 0.1.6-alpha.2: the scoped session identity the Gateway's
  // workspaceFileScope lookup resolves for the document-preview surface
  // (`workspaceFiles.*`, `officeToPdf.render`) — carries a SessionId on the
  // wire exactly like `sessionId`.
  "workspaceFileScopeId"
];
function collectIds(value) {
  if (typeof value === "string") return value === "" ? [] : [value];
  if (Array.isArray(value)) return value.flatMap(collectIds);
  if (typeof value === "object" && value !== null) {
    const record = value;
    for (const key of ["id", "sessionId", "sessionIds", "agentId", "workspaceId"]) {
      const nested = record[key];
      if (nested !== void 0) return collectIds(nested);
    }
    for (const [k, v] of Object.entries(record)) {
      if (GUARDED_ID_FIELDS.includes(k)) {
        return collectIds(v);
      }
    }
  }
  return [];
}
function guardedIds(args) {
  if (typeof args !== "object" || args === null) return [];
  return Object.entries(args).flatMap(([key, value]) => GUARDED_ID_FIELDS.includes(key) ? collectIds(value) : guardedIds(value));
}
function forbidden(namespace, method) {
  return Object.assign(new Error(`dsh-login: forbidden: ${namespace}.${method}`), { code: "forbidden" });
}
function wrapRemoteGateway(gateway, resolveUser, owns = () => false) {
  const allowed = (user, namespace, method) => {
    if (user.isAdmin) return true;
    if (ADMIN_ONLY_NAMESPACES.has(namespace)) return false;
    return USER_ALLOWED.has(`${namespace}.${method}`);
  };
  const ownershipGuarded = (user, request) => {
    if (user.isAdmin) return true;
    return guardedIds(request.args).every((id) => owns(id));
  };
  const refuse = (user, request) => user === void 0 || !allowed(user, request.namespace, request.method) || !ownershipGuarded(user, request);
  return {
    // Forward every non-dispatch member of the live gateway unchanged
    // (e.g. DSH 0.2.0-rc.2's `hasLiveClient()`), then override the two
    // dispatch methods with the guarded implementations.
    ...gateway,
    async invoke(request) {
      if (refuse(resolveUser(), request)) throw forbidden(request.namespace, request.method);
      return gateway.invoke(request);
    },
    async stream(request) {
      if (refuse(resolveUser(), request)) throw forbidden(request.namespace, request.method);
      return gateway.stream(request);
    }
  };
}
function createRemoteIsolation(options) {
  const resolveUser = () => {
    const sid = options.currentSessionId();
    if (sid === void 0) return void 0;
    const adminUser = options.isAdminSession?.(sid);
    if (adminUser !== void 0 && adminUser !== "") {
      return { username: adminUser, isAdmin: true };
    }
    const username = options.ownership.lookup(sid);
    if (username === void 0 || username === "") return void 0;
    return { username, isAdmin: options.isAdmin?.(username) ?? false };
  };
  const owns = (id) => {
    const user = resolveUser();
    if (user === void 0) return false;
    if (user.isAdmin) return true;
    return options.ownership.lookup(id) === user.username;
  };
  return { resolveUser, owns };
}

// src/policy/bridge-list-filter.ts
function extractSessionItems(value) {
  const items = envelopeValue(value);
  if (items === void 0) return void 0;
  const record = items;
  if (!Array.isArray(record.items)) return void 0;
  const headers = [];
  for (const item of record.items) {
    if (typeof item !== "object" || item === null) return void 0;
    const sessionId = item.sessionId;
    if (typeof sessionId !== "string" || sessionId === "") return void 0;
    const parentSessionId = item.parentSessionId;
    headers.push(
      typeof parentSessionId === "string" && parentSessionId !== "" ? { sessionId, parentSessionId } : { sessionId }
    );
  }
  return headers;
}
function envelopeValue(value) {
  if (typeof value !== "object" || value === null) return void 0;
  const result = value.result;
  if (typeof result !== "object" || result === null) return value;
  const record = result;
  return record.ok === true ? record.value : void 0;
}
function ownedSessionClosure(username, items, ownership) {
  const owned = /* @__PURE__ */ new Set();
  for (const [sid, owner] of ownership.entries()) {
    if (owner === username) owned.add(sid);
  }
  const byParent = /* @__PURE__ */ new Map();
  for (const item of items) {
    if (item.parentSessionId === void 0) continue;
    const list = byParent.get(item.parentSessionId);
    if (list === void 0) byParent.set(item.parentSessionId, [item.sessionId]);
    else list.push(item.sessionId);
  }
  let grew = true;
  while (grew) {
    grew = false;
    for (const sid of [...owned]) {
      for (const child of byParent.get(sid) ?? []) {
        if (!owned.has(child)) {
          owned.add(child);
          ownership.record(child, username);
          grew = true;
        }
      }
    }
  }
  return owned;
}
async function probeOwnedSessionIds(username, ownership, gateway) {
  let items = [];
  if (gateway !== void 0) {
    try {
      const value = await gateway.invoke({ namespace: "session", method: "list", args: {} });
      const extracted = extractSessionItems(value);
      if (extracted !== void 0) items = extracted;
    } catch {
    }
  }
  return ownedSessionClosure(username, items, ownership);
}
function filterSessionItemsValue(value, owned) {
  if (typeof value !== "object" || value === null) return void 0;
  const payload = envelopeValue(value);
  if (payload === void 0) return void 0;
  const record = payload;
  if (!Array.isArray(record.items)) return void 0;
  const items = [];
  for (const item of record.items) {
    if (typeof item !== "object" || item === null) return void 0;
    const sessionId = item.sessionId;
    if (typeof sessionId !== "string" || sessionId === "") return void 0;
    if (owned.has(sessionId)) items.push(item);
  }
  const filtered = { ...payload, items };
  if (value.result !== void 0) {
    return { ...value, result: { ok: true, value: filtered } };
  }
  return filtered;
}
function filterWorkspaceListValue(value, owned) {
  if (typeof value !== "object" || value === null) return void 0;
  const payload = envelopeValue(value);
  if (payload === void 0) return void 0;
  const record = payload;
  if (!Array.isArray(record.items) || !Array.isArray(record.archivedSessionIds)) return void 0;
  const items = [];
  for (const workspace of record.items) {
    if (typeof workspace !== "object" || workspace === null) return void 0;
    const sessionIds = workspace.sessionIds;
    if (!Array.isArray(sessionIds)) return void 0;
    const kept = sessionIds.filter((id) => typeof id === "string" && owned.has(id));
    if (kept.length > 0) items.push({ ...workspace, sessionIds: kept });
  }
  const archivedSessionIds = record.archivedSessionIds.filter(
    (id) => typeof id === "string" && owned.has(id)
  );
  const filtered = { ...payload, items, archivedSessionIds };
  if (value.result !== void 0) {
    return { ...value, result: { ok: true, value: filtered } };
  }
  return filtered;
}
var RECORD_METHODS = /* @__PURE__ */ new Set(["session.create", "session.fork", "workspace.create"]);
var FILTER_METHODS = /* @__PURE__ */ new Set(["session.list", "workspace.list"]);
function recordOwnershipFromResponse(envelope, username, ownership) {
  const payload = envelopeValue(envelope);
  if (typeof payload !== "object" || payload === null) return;
  const sessionId = payload.sessionId;
  const id = payload.id;
  if (typeof sessionId === "string" && sessionId !== "") {
    ownership.record(sessionId, username);
    return;
  }
  if (typeof id === "string" && id !== "") ownership.record(id, username);
  const workspace = payload.workspace;
  if (typeof workspace === "object" && workspace !== null) {
    const workspaceId = workspace.workspaceId;
    if (typeof workspaceId === "string" && workspaceId !== "") ownership.record(workspaceId, username);
  }
}

// src/seam/dispatch-guard.ts
var REMOTE_EVENT_STREAM_ENDPOINT = "$events";
var REMOTE_EVENT_RESULT_ENDPOINT = "$events/result";
var WORKSPACE_FOLLOW_ENDPOINT = "workspace/follow";
var SESSION_SEARCH_STREAM_ENDPOINT = "session/searchStream";
var SESSION_CONTROL_ENDPOINT = "session/control";
var SESSION_STATUS_FOLLOW_ENDPOINT = "sessionStatus/follow";
var OWNED_SET_TTL_MS = 2e3;
var WRAPPER_CACHE_LIMIT = 1024;
var PEER_USER = /* @__PURE__ */ Symbol("dsh-login.peer-user");
function deniedRpc() {
  return { ok: false, error: { code: "forbidden", message: "not permitted for this user", details: {} } };
}
function deniedStreamError(endpoint) {
  return Object.assign(new Error(`dsh-login: forbidden stream: ${endpoint}`), { code: "forbidden" });
}
function peerUser(peer) {
  if (typeof peer !== "object" || peer === null) return void 0;
  const tagged = peer;
  const user = tagged[PEER_USER];
  if (typeof user !== "object" || user === null) return void 0;
  const username = user.username;
  if (typeof username !== "string" || username === "") return void 0;
  return { username, isAdmin: user.isAdmin === true };
}
function installAdmitShadow(connection, deps, warn) {
  const target = connection;
  if (typeof target.admit !== "function") {
    warn("dsh-login: stream guard skipped \u2014 connection service has no admit(request) surface");
    return () => {
    };
  }
  const original = target.admit;
  const hadOwnAdmit = Object.prototype.hasOwnProperty.call(target, "admit");
  const browserPeer = target.browserPeer;
  const wrappers = /* @__PURE__ */ new Map();
  const shadow = function admit(request) {
    const admission = original.call(this, request);
    if (typeof admission !== "object" || admission === null) return admission;
    if (admission.peer === void 0 || admission.peer === null) return admission;
    const isBrowser = browserPeer !== void 0 && admission.peer === browserPeer;
    const token = extractSessionToken(request.headers?.cookie);
    if (token !== void 0) {
      const session = deps.store.verify(token);
      if (session !== void 0) {
        return { ...admission, peer: wrapTagged(admission.peer, { username: session.user, isAdmin: session.isAdmin }, token, wrappers) };
      }
    }
    return isBrowser ? { rejection: 401 } : admission;
  };
  return replaceMethod(target, "admit", original, shadow, hadOwnAdmit, warn);
}
function replaceMethod(target, key, original, shadow, hadOwn, warn) {
  let installed = false;
  try {
    target[key] = shadow;
    installed = target[key] === shadow;
  } catch {
    installed = false;
  }
  if (!installed) {
    try {
      const descriptor = Object.getOwnPropertyDescriptor(target, key);
      Object.defineProperty(target, key, {
        value: shadow,
        configurable: descriptor?.configurable ?? true,
        enumerable: descriptor?.enumerable ?? true,
        writable: descriptor?.writable ?? true
      });
      installed = target[key] === shadow;
    } catch {
      installed = false;
    }
  }
  if (!installed) {
    warn(`dsh-login: stream guard could not shadow ${key} \u2014 property is not writable/configurable; channel left unguarded`);
    return () => {
    };
  }
  return () => {
    try {
      if (target[key] !== shadow) return;
      if (hadOwn) {
        try {
          target[key] = original;
        } catch {
          Object.defineProperty(target, key, { value: original, configurable: true, writable: true });
        }
      } else {
        delete target[key];
      }
    } catch {
    }
  };
}
function tagPeer(peer, user) {
  const tagged = peer;
  if (tagged[PEER_USER] !== void 0) return;
  try {
    Object.defineProperty(peer, PEER_USER, { value: user, enumerable: false, writable: false, configurable: true });
  } catch {
  }
}
function wrapTagged(peer, user, token, cache) {
  const key = `${peer.id}|${token}`;
  const existing = cache.get(key);
  if (existing !== void 0) return existing;
  const wrapper = Object.create(peer);
  Object.defineProperty(wrapper, PEER_USER, { value: user, enumerable: false, writable: false, configurable: false });
  cache.set(key, wrapper);
  if (cache.size > WRAPPER_CACHE_LIMIT) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
  return wrapper;
}
function installDispatchShadows(gateway, deps, warn) {
  if (gateway === void 0) {
    warn("dsh-login: stream guard skipped \u2014 typertGateway service is unavailable");
    return () => {
    };
  }
  const target = gateway;
  const uninstalls = [];
  if (typeof target.dispatchRpc === "function") {
    uninstalls.push(shadowRpc(target, deps, warn));
  } else {
    warn("dsh-login: stream guard skipped \u2014 gateway service has no dispatchRpc surface");
  }
  if (typeof target.openWireStream === "function") {
    uninstalls.push(shadowStream(target, deps, warn));
  } else {
    warn("dsh-login: stream guard skipped \u2014 gateway service has no openWireStream surface (streaming methods stay unguarded)");
  }
  return () => {
    for (const uninstall of uninstalls) uninstall();
  };
}
function shadowRpc(target, deps, warn) {
  const original = target.dispatchRpc;
  const hadOwn = Object.prototype.hasOwnProperty.call(target, "dispatchRpc");
  const warnedUnknown = /* @__PURE__ */ new Set();
  const shadow = async function dispatchRpc(...args) {
    if (await refreshedVerdict(args[0], args[1], args[3], deps, warnedUnknown, warn) === "deny") return deniedRpc();
    return original.apply(this, args);
  };
  return replaceMethod(target, "dispatchRpc", original, shadow, hadOwn, warn);
}
function shadowStream(target, deps, warn) {
  const original = target.openWireStream;
  const hadOwn = Object.prototype.hasOwnProperty.call(target, "openWireStream");
  const warnedUnknown = /* @__PURE__ */ new Set();
  const shadow = async function openWireStream(...args) {
    const endpoint = args[0];
    if (await refreshedVerdict(endpoint, args[1], args[3], deps, warnedUnknown, warn) === "deny") {
      throw deniedStreamError(typeof endpoint === "string" ? endpoint : "stream");
    }
    const result = await original.apply(this, args);
    if (endpoint === WORKSPACE_FOLLOW_ENDPOINT) {
      return wrapFilteredStreamSource(
        "workspace.follow",
        result,
        args[3],
        deps,
        warn,
        (stream, user) => filterWorkspaceFollowFrames(stream, deps, user)
      );
    }
    if (endpoint === SESSION_SEARCH_STREAM_ENDPOINT) {
      return wrapFilteredStreamSource(
        "session.searchStream",
        result,
        args[3],
        deps,
        warn,
        (stream, user) => filterSessionSearchFrames(stream, deps, user)
      );
    }
    if (endpoint === SESSION_CONTROL_ENDPOINT) {
      return wrapFilteredStreamSource(
        "session.control",
        result,
        args[3],
        deps,
        warn,
        (stream, user) => filterSessionControlFrames(stream, deps, user)
      );
    }
    if (endpoint === SESSION_STATUS_FOLLOW_ENDPOINT) {
      return wrapFilteredStreamSource(
        "sessionStatus.follow",
        result,
        args[3],
        deps,
        warn,
        (stream, user) => filterSessionStatusFrames(stream, deps, user)
      );
    }
    if (endpoint === REMOTE_EVENT_STREAM_ENDPOINT) {
      return wrapFilteredStreamSource(
        "$events",
        result,
        args[3],
        deps,
        warn,
        (stream, user) => filterRemoteEventFrames(stream, deps, user, warn, warnedUnknown)
      );
    }
    return result;
  };
  return replaceMethod(target, "openWireStream", original, shadow, hadOwn, warn);
}
async function refreshedVerdict(...args) {
  const verdict = dispatchVerdict(...args);
  const user = peerUser(args[2]);
  if (verdict === "pass" || user === void 0) return verdict;
  await probeOwnedSessionIds(user.username, args[3].ownership, args[3].sessionSource());
  return dispatchVerdict(...args);
}
function dispatchVerdict(endpoint, payload, peer, deps, warnedUnknown, warn) {
  const user = peerUser(peer);
  if (user === void 0) return "pass";
  if (user.isAdmin) return "pass";
  if (typeof endpoint !== "string" || endpoint === "") return "pass";
  if (endpoint === REMOTE_EVENT_STREAM_ENDPOINT || endpoint === REMOTE_EVENT_RESULT_ENDPOINT) return "pass";
  const parts = endpoint.split("/");
  if (parts.length !== 2) return "pass";
  const dotted = `${parts[0]}.${parts[1]}`;
  const classification = classifyWireMethod(dotted);
  if (classification !== "user") {
    if (classification === "unknown" && !warnedUnknown.has(dotted)) {
      warnedUnknown.add(dotted);
      warn(`dsh-login: stream guard denied unknown wire method '${dotted}' \u2014 upstream may have renamed it; refresh src/api-filter.ts`);
    }
    return "deny";
  }
  let args = readDispatchArgs(payload);
  if (endpoint === "session/create") {
    const { request } = args ?? {};
    args = { ...args, request: { ...request, workspaceId: void 0 } };
  }
  for (const id of guardedIds(args)) {
    if (deps.ownership.lookup(id) !== user.username) return "deny";
  }
  return "pass";
}
function readDispatchArgs(payload) {
  if (typeof payload !== "object" || payload === null) return void 0;
  return payload.args;
}
function wrapFilteredStreamSource(label, source, peer, deps, warn, makeFilter) {
  const user = peerUser(peer);
  if (user === void 0 || user.isAdmin) return source;
  if (typeof source !== "object" || source === null) return source;
  if (typeof source[Symbol.asyncIterator] !== "function") {
    warn(`dsh-login: ${label} guard skipped \u2014 upstream stream handle is not async-iterable`);
    return source;
  }
  return makeFilter(source, user);
}
function createOwnedResolver(username, deps, ttlMs) {
  let cached;
  let inflight;
  const load = async (force) => {
    const now = Date.now();
    if (!force && ttlMs > 0 && cached !== void 0 && now - cached.at < ttlMs) return cached.value;
    if (inflight !== void 0) return inflight;
    const run = probeOwnedSessionIds(username, deps.ownership, deps.sessionSource()).then((value) => {
      cached = { at: Date.now(), value };
      return value;
    }).finally(() => {
      inflight = void 0;
    });
    inflight = run;
    return run;
  };
  return {
    async isOwned(id) {
      if (deps.ownership.lookup(id) === username) return true;
      const set2 = await load(ttlMs <= 0);
      return set2.has(id);
    },
    set: () => load(ttlMs <= 0)
  };
}
async function* filterSessionSearchFrames(source, deps, user) {
  const owned = createOwnedResolver(user.username, deps, 0);
  for await (const raw of source) {
    if (typeof raw !== "object" || raw === null) continue;
    const frame = raw;
    if (frame.type === "matches") {
      if (!Array.isArray(frame.items)) continue;
      const ownedSet = await owned.set();
      const items = frame.items.filter((item) => {
        if (typeof item !== "object" || item === null) return false;
        const sessionId = item.sessionId;
        return typeof sessionId === "string" && sessionId !== "" && ownedSet.has(sessionId);
      });
      yield { ...frame, items };
      continue;
    }
    if (frame.type === "done") yield frame;
  }
}
async function* filterSessionControlFrames(source, deps, user, ttlMs = OWNED_SET_TTL_MS) {
  const owned = createOwnedResolver(user.username, deps, ttlMs);
  for await (const raw of source) {
    if (!isPlainishObject(raw)) continue;
    const frame = raw;
    if (frame.type === "baseline") {
      if (!isPlainishObject(frame.value)) continue;
      const value = frame.value;
      if (!isPlainishObject(value.projections)) continue;
      const projections = {};
      for (const [sessionId, projection] of Object.entries(value.projections)) {
        if (await owned.isOwned(sessionId)) projections[sessionId] = projection;
      }
      yield { ...frame, value: { ...value, projections } };
      continue;
    }
    if (frame.type === "projection" && typeof frame.sessionId === "string") {
      if (await owned.isOwned(frame.sessionId)) yield frame;
    }
  }
}
async function* filterSessionStatusFrames(source, deps, user, ttlMs = OWNED_SET_TTL_MS) {
  const owned = createOwnedResolver(user.username, deps, ttlMs);
  for await (const raw of source) {
    if (!isPlainishObject(raw)) continue;
    const frame = raw;
    if (frame.type === "baseline") {
      if (!Array.isArray(frame.items)) continue;
      const items = [];
      for (const item of frame.items) {
        if (!isPlainishObject(item) || typeof item.sessionId !== "string") continue;
        if (await owned.isOwned(item.sessionId)) items.push(item);
      }
      yield { ...frame, items };
      continue;
    }
    if (frame.type === "changed" && isPlainishObject(frame.state) && typeof frame.state.sessionId === "string") {
      if (await owned.isOwned(frame.state.sessionId)) yield frame;
    }
  }
}
var SESSION_ARG0_EVENT_EMITS = /* @__PURE__ */ new Set([
  "api-session/activity",
  "api-session/error",
  "api-session/removed",
  "api-session/status",
  "agent-preset/selected"
]);
var SESSION_ARG0_FIELD_EVENT_EMITS = /* @__PURE__ */ new Set([
  "api-session/added",
  // SessionSummary.sessionId
  "goal/activation-changed"
  // GoalActivationChanged.sessionId
]);
var USER_BENIGN_EVENT_EMITS = /* @__PURE__ */ new Set([
  "commands/change",
  "llm/adapters-updated",
  "llm/models-updated",
  "permission-presets/catalog-changed",
  "schedule/changed"
]);
var USER_AGENT_WATERFALLS = /* @__PURE__ */ new Set([
  "approval/request",
  "user-questions/request"
]);
function isPlainishObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
async function* filterRemoteEventFrames(source, deps, user, warn, warnedEvents = /* @__PURE__ */ new Set(), ttlMs = OWNED_SET_TTL_MS) {
  const owned = createOwnedResolver(user.username, deps, ttlMs);
  const deliveredWaterfalls = /* @__PURE__ */ new Set();
  let readySeen = false;
  for await (const raw of source) {
    if (!isPlainishObject(raw)) continue;
    const frame = raw;
    if (frame.type === "ready") {
      if (!readySeen) {
        readySeen = true;
        yield raw;
      }
      continue;
    }
    if (!readySeen) continue;
    if (frame.type === "emit") {
      if (typeof frame.event !== "string" || !Array.isArray(frame.args)) continue;
      const name2 = frame.event;
      if (SESSION_ARG0_EVENT_EMITS.has(name2)) {
        const id = frame.args[0];
        if (typeof id === "string" && await owned.isOwned(id)) yield raw;
        continue;
      }
      if (SESSION_ARG0_FIELD_EVENT_EMITS.has(name2)) {
        const first = frame.args[0];
        const id = isPlainishObject(first) ? first.sessionId : void 0;
        if (typeof id === "string" && await owned.isOwned(id)) yield raw;
        continue;
      }
      if (USER_BENIGN_EVENT_EMITS.has(name2)) {
        yield raw;
        continue;
      }
      if (!warnedEvents.has(name2)) {
        warnedEvents.add(name2);
        warn?.(`dsh-login: $events guard dropped non-user or unknown event '${name2}' for non-admin users`);
      }
      continue;
    }
    if (frame.type === "waterfall") {
      if (typeof frame.event !== "string") continue;
      if (!USER_AGENT_WATERFALLS.has(frame.event)) {
        if (!warnedEvents.has(frame.event)) {
          warnedEvents.add(frame.event);
          warn?.(`dsh-login: $events guard dropped non-user waterfall '${frame.event}' for non-admin users`);
        }
        continue;
      }
      if (typeof frame.agentId !== "string" || typeof frame.eventId !== "string") continue;
      if (await owned.isOwned(frame.agentId)) {
        deliveredWaterfalls.add(frame.eventId);
        yield raw;
      }
      continue;
    }
    if (frame.type === "cancel") {
      if (typeof frame.eventId === "string" && deliveredWaterfalls.delete(frame.eventId)) yield raw;
    }
  }
}
async function* filterWorkspaceFollowFrames(source, deps, user) {
  const model = /* @__PURE__ */ new Map();
  const delivered = /* @__PURE__ */ new Set();
  const environments = /* @__PURE__ */ new Map();
  let order = [];
  let archived = [];
  let pinned = [];
  const stringList = (value) => Array.isArray(value) ? value.filter((entry) => typeof entry === "string" && entry !== "") : [];
  const environmentIdOf = (item) => {
    const environmentId = item.defaultEnvironmentId;
    return typeof environmentId === "string" && environmentId !== "" ? environmentId : void 0;
  };
  const environmentsFor = (items) => {
    const result = [];
    for (const item of items) {
      const environmentId = environmentIdOf(item);
      if (environmentId === void 0) continue;
      const environment = environments.get(environmentId);
      if (environment !== void 0) result.push(environment);
    }
    return result;
  };
  const ownsWorkspace = (item, owned) => {
    const workspaceId = item.workspaceId;
    if (typeof workspaceId !== "string" || workspaceId === "") return false;
    if (deps.ownership.lookup(workspaceId) === user.username) return true;
    for (const sessionId of stringList(item.sessionIds)) {
      if (owned.has(sessionId)) return true;
    }
    return false;
  };
  const narrowItem = (item, owned) => ({
    ...item,
    sessionIds: stringList(item.sessionIds).filter((sessionId) => owned.has(sessionId))
  });
  const filteredBaseline = (owned) => {
    const ids = order.length > 0 ? order : [...model.keys()];
    const items = [];
    for (const id of ids) {
      const item = model.get(id);
      if (item !== void 0 && ownsWorkspace(item, owned)) items.push(narrowItem(item, owned));
    }
    delivered.clear();
    for (const item of items) {
      const workspaceId = item.workspaceId;
      if (typeof workspaceId === "string") delivered.add(workspaceId);
    }
    return {
      type: "replace",
      value: {
        items,
        environments: environmentsFor(items),
        archivedSessionIds: archived.filter((sessionId) => owned.has(sessionId)),
        pinnedSessionIds: pinned.filter((sessionId) => owned.has(sessionId))
      }
    };
  };
  const visibleId = (id, owned) => {
    const item = model.get(id);
    return item !== void 0 && ownsWorkspace(item, owned);
  };
  for await (const raw of source) {
    if (typeof raw !== "object" || raw === null) continue;
    const frame = raw;
    const owned = await probeOwnedSessionIds(user.username, deps.ownership, deps.sessionSource());
    switch (frame.type) {
      case "baseline":
      case "replace": {
        const value = frame.value;
        if (typeof value !== "object" || value === null || !Array.isArray(value.items)) continue;
        const baseline = value;
        model.clear();
        delivered.clear();
        environments.clear();
        archived = stringList(baseline.archivedSessionIds);
        pinned = stringList(baseline.pinnedSessionIds);
        if (Array.isArray(baseline.environments)) {
          for (const entry of baseline.environments) {
            if (typeof entry !== "object" || entry === null) continue;
            const environment = entry;
            const environmentId = environment.environmentId;
            if (typeof environmentId !== "string" || environmentId === "") continue;
            environments.set(environmentId, environment);
          }
        }
        const items = [];
        for (const entry of baseline.items) {
          if (typeof entry !== "object" || entry === null) continue;
          const item = entry;
          const workspaceId = item.workspaceId;
          if (typeof workspaceId !== "string" || workspaceId === "") continue;
          model.set(workspaceId, item);
          if (ownsWorkspace(item, owned)) {
            delivered.add(workspaceId);
            items.push(narrowItem(item, owned));
          }
        }
        yield {
          type: frame.type,
          value: {
            ...baseline,
            items,
            environments: environmentsFor(items),
            archivedSessionIds: archived.filter((sessionId) => owned.has(sessionId)),
            pinnedSessionIds: pinned.filter((sessionId) => owned.has(sessionId))
          }
        };
        break;
      }
      case "upsert": {
        const workspace = frame.workspace;
        if (typeof workspace !== "object" || workspace === null) continue;
        const item = workspace;
        const workspaceId = item.workspaceId;
        if (typeof workspaceId !== "string" || workspaceId === "") continue;
        model.set(workspaceId, item);
        if (ownsWorkspace(item, owned)) {
          const introduced = !delivered.has(workspaceId);
          delivered.add(workspaceId);
          if (introduced) {
            const environmentId = environmentIdOf(item);
            const environment = environmentId === void 0 ? void 0 : environments.get(environmentId);
            if (environment !== void 0) yield { type: "environment", environment };
          }
          yield { type: "upsert", workspace: narrowItem(item, owned) };
        } else if (delivered.has(workspaceId)) {
          delivered.delete(workspaceId);
          yield filteredBaseline(owned);
        }
        break;
      }
      case "remove": {
        const workspaceId = frame.workspaceId;
        if (typeof workspaceId !== "string" || workspaceId === "") continue;
        model.delete(workspaceId);
        if (delivered.delete(workspaceId)) yield frame;
        break;
      }
      case "order": {
        order = stringList(frame.workspaceIds);
        if (delivered.size === 0) break;
        let lost = false;
        for (const id of delivered) {
          if (!visibleId(id, owned)) {
            lost = true;
            break;
          }
        }
        if (lost) {
          yield filteredBaseline(owned);
          break;
        }
        const ids = order.length > 0 ? order : [...model.keys()];
        yield { type: "order", workspaceIds: ids.filter((id) => visibleId(id, owned)) };
        break;
      }
      case "archived": {
        archived = stringList(frame.archivedSessionIds);
        yield { type: "archived", archivedSessionIds: archived.filter((sessionId) => owned.has(sessionId)) };
        break;
      }
      case "pinned": {
        pinned = stringList(frame.pinnedSessionIds);
        yield { type: "pinned", pinnedSessionIds: pinned.filter((sessionId) => owned.has(sessionId)) };
        break;
      }
      case "environment": {
        const environment = frame.environment;
        if (typeof environment !== "object" || environment === null) continue;
        const record = environment;
        const environmentId = record.environmentId;
        if (typeof environmentId !== "string" || environmentId === "") continue;
        environments.set(environmentId, record);
        let holders = 0;
        let anyHidden = false;
        for (const id of delivered) {
          const item = model.get(id);
          if (item === void 0 || environmentIdOf(item) !== environmentId) continue;
          holders += 1;
          if (!visibleId(id, owned)) anyHidden = true;
        }
        if (holders === 0) break;
        if (anyHidden) yield filteredBaseline(owned);
        else yield { type: "environment", environment: record };
        break;
      }
      case "environmentRemoved": {
        const environmentId = frame.environmentId;
        if (typeof environmentId !== "string" || environmentId === "") continue;
        environments.delete(environmentId);
        yield { type: "environmentRemoved", environmentId };
        break;
      }
      default:
        continue;
    }
  }
}

// src/seam/web-auth.ts
var PEER_CACHE_LIMIT = 256;
function readHeader(headers, name2) {
  if (headers === void 0) return void 0;
  const get = headers.get;
  if (typeof get === "function") return get.call(headers, name2) ?? void 0;
  const record = headers;
  const value = record[name2];
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.join("; ");
  return void 0;
}
function sessionFromHeaders(headers, store) {
  const token = extractSessionToken(readHeader(headers, "cookie"));
  if (token === void 0) return void 0;
  const session = store.verify(token);
  if (session === void 0) return void 0;
  return { token, user: { username: session.user, isAdmin: session.isAdmin } };
}
function createWebIdentity(ctx, store) {
  const peers = /* @__PURE__ */ new Map();
  const connection = () => ctx.get("connection");
  function peerForSession(token, user) {
    const existing = peers.get(token);
    if (existing !== void 0) return existing;
    const service = connection();
    if (typeof service?.createPeer !== "function") return void 0;
    if (peers.size >= PEER_CACHE_LIMIT) {
      const oldest = peers.keys().next();
      if (!oldest.done) {
        const evicted = peers.get(oldest.value);
        peers.delete(oldest.value);
        if (evicted !== void 0) void evicted.dispose().catch(() => {
        });
      }
    }
    const peer = service.createPeer({ principal: { kind: "owner" } });
    tagPeer(peer, user);
    peers.set(token, peer);
    return peer;
  }
  function authenticate(headers) {
    const session = sessionFromHeaders(headers, store);
    if (session === void 0) return void 0;
    return peerForSession(session.token, session.user);
  }
  function register(service) {
    const authentication = service.authentication;
    if (authentication === void 0) return () => {
    };
    const off = authentication.register({ authenticate: (request) => authenticate(request.headers) });
    return () => {
      void off().catch(() => {
      });
    };
  }
  function disposeAll() {
    const cached = [...peers.values()];
    peers.clear();
    for (const peer of cached) void peer.dispose().catch(() => {
    });
  }
  return { peerForSession, authenticate, register, disposeAll };
}

// src/lib/raw-routes.ts
var RAW_ROUTES = [
  {
    methods: ["POST"],
    path: "/api/session/uploadFileBinary",
    ownership: "sessionId-query"
  },
  {
    methods: ["GET", "HEAD"],
    path: "/api/session.export",
    ownership: "sessionId-query"
  },
  {
    methods: ["GET", "HEAD"],
    path: "/api/session.markdown",
    ownership: "sessionId-query"
  }
];
var ADMIN_ONLY_RAW_PATHS = /* @__PURE__ */ new Set([
  // ui-deliverables: host desktop app / deliverable summary surfaces
  "/api/present.host",
  "/api/present.open",
  "/api/changes.summary",
  "/api/changes.open",
  "/api/changes.diff",
  // chat archive import (operator DeepSeek account data)
  "/api/deepseek-chat-import/archive",
  "/api/deepseek-chat-import/account",
  // bundle/market detail documents and images
  "/api/plugin-manager/detail-file",
  "/api/plugin-market/detail-file",
  // experimental inspector bootstrap (CDP debugging on the host)
  "/api/experimental-inspector/bootstrap",
  // LiveShare host-owner credential and sign-in flow
  "/api/liveshare.ownerCredential",
  "/api/liveshare.ownerLoginStart",
  "/api/liveshare.ownerLoginCancel",
  "/api/liveshare.ownerLoginStatus"
]);
function rawPathname(url) {
  if (url === void 0) return void 0;
  try {
    return new URL(url, "http://dsh-login.invalid/").pathname;
  } catch {
    return void 0;
  }
}
function matchRawRoute(url, method) {
  if (url === void 0 || method === void 0) return void 0;
  const pathname = rawPathname(url);
  if (pathname === void 0) return void 0;
  const rule = RAW_ROUTES.find((candidate) => candidate.methods.includes(method.toUpperCase()) && candidate.path === pathname);
  if (rule === void 0) return void 0;
  const rawSessionId = rule.ownership === "sessionId-query" ? new URL(url, "http://dsh-login.invalid/").searchParams.get("sessionId") : null;
  return {
    rule,
    sessionId: rawSessionId === null || rawSessionId === "" ? void 0 : rawSessionId
  };
}

// src/seam/api-bridge-auth.ts
var DENY_BODY_LIMIT_BYTES = 1 << 20;
function endpointFromUrl(url) {
  if (url === void 0) return void 0;
  const path = url.split("?")[0].split("#")[0];
  if (!path.startsWith("/api/")) return void 0;
  return path.slice("/api/".length).split("/").join(".");
}
function createApiBridgeAuth(deps) {
  const deny403 = (response) => {
    response.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
    response.end("forbidden");
  };
  const denyRaw = (response, status, code, message) => {
    const body = JSON.stringify({ ok: false, error: { code, message, details: {} } });
    response.writeHead(status, {
      "content-type": "application/json; charset=utf-8",
      "content-length": String(Buffer.byteLength(body))
    });
    response.end(body);
  };
  const denyQuiet = async (request, response) => {
    const rpcId = await readRequestRpcId(request);
    if (rpcId === void 0) {
      deny403(response);
      return;
    }
    const body = JSON.stringify({
      type: "server-response",
      rpcId,
      result: { ok: false, error: { code: "forbidden", message: "not permitted for this user", details: {} } }
    });
    response.writeHead(200, {
      "content-type": "application/json",
      "content-length": String(Buffer.byteLength(body))
    });
    response.end(body);
  };
  return async (request, response, next) => {
    const token = extractSessionToken(request.headers.cookie);
    const session = token === void 0 ? void 0 : store_verify(deps, token);
    if (session === void 0) {
      response.writeHead(401, { "content-type": "text/plain; charset=utf-8" });
      response.end("unauthorized");
      return;
    }
    deps.store.cleanup();
    const user = { username: session.user, isAdmin: session.isAdmin };
    if (user.isAdmin) {
      const adminEndpoint = endpointFromUrl(request.url);
      if (adminEndpoint !== void 0 && RECORD_METHODS.has(adminEndpoint)) {
        attachResponseTee(response, {
          endpoint: adminEndpoint,
          username: user.username,
          ownership: deps.ownership,
          owned: void 0
        });
      }
      return next();
    }
    if (deps.provisioner !== void 0) {
      void deps.provisioner.ensure(user).catch(() => {
      });
    }
    const rawPath = rawPathname(request.url);
    if (rawPath !== void 0 && ADMIN_ONLY_RAW_PATHS.has(rawPath)) {
      denyRaw(response, 403, "forbidden", "admin role required");
      return;
    }
    const raw = matchRawRoute(request.url, request.method);
    if (raw !== void 0) {
      if (raw.sessionId === void 0) {
        denyRaw(response, 400, "invalid-arguments", "sessionId is required");
        return;
      }
      if (deps.ownership.lookup(raw.sessionId) !== user.username) {
        denyRaw(response, 403, "forbidden", "session not owned by this user");
        return;
      }
      return next();
    }
    if (request.method !== "POST") return next();
    const endpoint = endpointFromUrl(request.url);
    if (endpoint === void 0) return next();
    if (endpoint === "$events.result") return next();
    if (!USER_ALLOWED.has(endpoint)) {
      if (!isKnownWireMethod(endpoint)) {
        try {
          deps.onUnknownMethod?.(endpoint, user.username);
        } catch {
        }
      }
      if (deps.quietDenials) {
        await denyQuiet(request, response);
        return;
      }
      deny403(response);
      return;
    }
    if (FILTER_METHODS.has(endpoint) || RECORD_METHODS.has(endpoint)) {
      const owned = FILTER_METHODS.has(endpoint) ? await resolveOwned(deps, user.username) : void 0;
      attachResponseTee(response, {
        endpoint,
        username: user.username,
        ownership: deps.ownership,
        owned
      });
    }
    return next();
  };
}
function store_verify(deps, token) {
  return deps.store.verify(token);
}
async function resolveOwned(deps, username) {
  if (deps.ownedProvider === void 0) return void 0;
  try {
    return await deps.ownedProvider(username);
  } catch {
    return void 0;
  }
}
async function readRequestRpcId(request) {
  try {
    const chunks = [];
    let size = 0;
    request.setEncoding?.("utf8");
    for await (const chunk of request) {
      const piece = typeof chunk === "string" ? Buffer.from(chunk, "utf8") : chunk;
      size += piece.length;
      if (size > DENY_BODY_LIMIT_BYTES) return void 0;
      chunks.push(piece);
    }
    const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (parsed.type !== "client-request" || typeof parsed.rpcId !== "string" || parsed.rpcId === "") {
      return void 0;
    }
    return parsed.rpcId;
  } catch {
    return void 0;
  }
}
function attachResponseTee(response, context) {
  const raw = response;
  const rawWriteHead = raw.writeHead.bind(response);
  const rawSetHeader = raw.setHeader.bind(response);
  const rawWrite = raw.write.bind(response);
  const rawEnd = raw.end.bind(response);
  const headers = {};
  let status;
  let statusMessage;
  const chunks = [];
  let finalCallback;
  let flushed = false;
  const captureHeader = (name2, value) => {
    headers[String(name2).toLowerCase()] = value;
  };
  response.setHeader = function(name2, value) {
    captureHeader(name2, value);
    return this;
  };
  response.writeHead = function(...args) {
    const first = args[0];
    if (typeof first === "number") status = first;
    for (const arg of args.slice(1)) {
      if (typeof arg === "string" && statusMessage === void 0 && status !== void 0 && args.length === 2) {
        statusMessage = arg;
        continue;
      }
      if (typeof arg === "object" && arg !== null) {
        for (const [key, value] of Object.entries(arg)) {
          captureHeader(key, value);
        }
      }
    }
    return this;
  };
  response.write = function(...args) {
    captureChunk(args);
    return true;
  };
  response.end = function(...args) {
    captureChunk(args);
    flush();
    return this;
  };
  function captureChunk(args) {
    let cb;
    for (let index = args.length - 1; index >= 0; index -= 1) {
      const arg = args[index];
      if (typeof arg === "function") {
        cb = arg;
        continue;
      }
      if (arg !== void 0 && arg !== null && arg !== 0) break;
    }
    const first = args[0];
    if (typeof first === "string" || first instanceof Buffer || first instanceof Uint8Array) {
      const encoding = typeof args[1] === "string" ? args[1] : "utf8";
      const data = first instanceof Buffer ? first : Buffer.from(first, encoding);
      chunks.push({ data, cb });
    } else if (cb !== void 0 && chunks.length > 0) {
      chunks[chunks.length - 1].cb = cb;
    } else if (cb !== void 0) {
      finalCallback = cb;
    }
  }
  function flush() {
    if (flushed) return;
    flushed = true;
    const original = Buffer.concat(chunks.map((chunk) => chunk.data));
    let body = original;
    let replayHeaders = true;
    try {
      if (status === 200 && isJsonBody(headers)) {
        const parsed = JSON.parse(original.toString("utf8"));
        if (FILTER_METHODS.has(context.endpoint)) {
          if (context.owned !== void 0) {
            const filtered = context.endpoint === "workspace.list" ? filterWorkspaceListValue(parsed, context.owned) : filterSessionItemsValue(parsed, context.owned);
            if (filtered !== void 0) body = Buffer.from(JSON.stringify(filtered), "utf8");
          }
        } else {
          recordOwnershipFromResponse(parsed, context.username, context.ownership);
        }
      }
    } catch {
    }
    void replayHeaders;
    if (!response.headersSent) {
      const outgoing = {};
      for (const [key, value] of Object.entries(headers)) {
        if (value !== void 0) outgoing[key] = value;
      }
      if (status !== void 0 || chunks.length > 0) {
        outgoing["content-length"] = String(body.length);
        delete outgoing["transfer-encoding"];
      }
      rawWriteHead(status ?? 200, statusMessage ?? "", outgoing);
    }
    if (body !== original) {
      const last = chunks[chunks.length - 1];
      if (last?.cb !== void 0) rawWrite(body, last.cb);
      else rawWrite(body);
    } else {
      for (const chunk of chunks) {
        if (chunk.cb !== void 0) {
          rawWrite(chunk.data, chunk.cb);
        } else {
          rawWrite(chunk.data);
        }
      }
    }
    if (finalCallback !== void 0) rawEnd(finalCallback);
    else rawEnd();
  }
}
function isJsonBody(headers) {
  const type = headers["content-type"];
  return typeof type === "string" && type.includes("application/json");
}

// src/state/provision.ts
import { mkdir as mkdir5 } from "node:fs/promises";
import { join as join2 } from "node:path";
function sandboxSegment(username) {
  return username.split(/[/\\]/).join("_").replace(/\.\.+/g, "_").replace(/^\.+/, "_").replace(/[^A-Za-z0-9._-]/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "").slice(0, 96) || "user";
}
var DefaultWorkspaceProvisioner = class {
  constructor(deps) {
    this.deps = deps;
  }
  deps;
  done = /* @__PURE__ */ new Set();
  /** Workspaces already registered but not yet seeded with a session, by username. */
  pending = /* @__PURE__ */ new Map();
  /**
   * Ensure `user` has a default workspace+sandbox. A no-op for admins and
   * for users already provisioned this run; skipped (without marking done)
   * while the toggle is off or no registry is resolvable yet.
   * Best-effort: any error is swallowed so the triggering request survives;
   * a partially completed provisioning (workspace created, session seed
   * failed) stays pending and retries only the missing half.
   */
  async ensure(user) {
    if (user.isAdmin) return;
    if (this.deps.enabled !== void 0 && !this.deps.enabled()) {
      this.done.delete(user.username);
      return;
    }
    if (this.done.has(user.username)) return;
    const registry = this.deps.workspaceRegistry ?? this.deps.getRegistry?.();
    if (registry === void 0) return;
    this.done.add(user.username);
    try {
      await this.provision(user.username, registry);
    } catch {
      this.done.delete(user.username);
    }
  }
  async provision(username, registry) {
    let workspaceId = this.pending.get(username);
    if (workspaceId === void 0) {
      const dir = join2(this.deps.workspaceRoot, sandboxSegment(username));
      await mkdir5(dir, { recursive: true });
      const workspace = await registry.create(dir, this.deps.title ?? username);
      workspaceId = workspace.id;
      this.pending.set(username, workspaceId);
    }
    this.deps.ownership.record(workspaceId, username);
    const api = this.deps.getApi();
    const create = api?.sessions?.create;
    if (create === void 0) {
      throw new Error("dsh-login: no session.create adapter available for default-workspace provisioning");
    }
    const res = await create({ rpcId: "dsh-login-default-workspace", payload: { workspaceId } });
    if (res?.result?.ok !== true || typeof res.result.value?.sessionId !== "string") {
      throw new Error("dsh-login: session.create returned no usable sessionId for default-workspace provisioning");
    }
    this.deps.ownership.record(res.result.value.sessionId, username);
    this.pending.delete(username);
  }
};

// src/seam/host-session-access.ts
function tryGetService(ctx, key) {
  try {
    const get = ctx.get;
    return get.call(ctx, key);
  } catch {
    return void 0;
  }
}
function extractSessionId(value) {
  if (typeof value !== "object" || value === null) return void 0;
  const direct = value.sessionId;
  if (typeof direct === "string" && direct !== "") return direct;
  for (const level of [value.value, envelopeValue(value)]) {
    if (typeof level !== "object" || level === null) continue;
    const sessionId = level.sessionId;
    if (typeof sessionId === "string" && sessionId !== "") return sessionId;
  }
  return void 0;
}
async function createSessionValue(ctx, payload) {
  const controller = tryGetService(ctx, "sessionController");
  if (typeof controller?.create === "function") {
    return controller.create(payload);
  }
  const gateway = tryGetService(ctx, "typertGateway");
  if (typeof gateway?.invoke === "function") {
    return gateway.invoke({ namespace: "session", method: "create", args: payload });
  }
  throw new Error("dsh-login: neither sessionController nor typertGateway is available for session.create");
}
function createHostSessionApi(ctx) {
  return () => ({
    sessions: {
      create: async (request) => {
        const value = await createSessionValue(ctx, request.payload);
        const sessionId = extractSessionId(value);
        if (sessionId === void 0) {
          throw new Error("dsh-login: session.create returned no sessionId");
        }
        return { result: { ok: true, value: { sessionId } } };
      }
    }
  });
}
function createHostSessionSource(ctx) {
  return {
    async invoke() {
      const controller = tryGetService(ctx, "sessionController");
      if (typeof controller?.list === "function") {
        return controller.list({}, new AbortController().signal);
      }
      const gateway = tryGetService(ctx, "typertGateway");
      if (typeof gateway?.invoke === "function") {
        return gateway.invoke({ namespace: "session", method: "list", args: {} });
      }
      throw new Error("dsh-login: neither sessionController nor typertGateway is available for session.list");
    }
  };
}

// src/lib/http-json.ts
import { homedir } from "node:os";
import { join as join3 } from "node:path";
var MAX_JSON_BODY_BYTES = 8192;
async function readBody(req, maxBytes = MAX_JSON_BODY_BYTES) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    if (Buffer.concat(chunks).length > maxBytes) {
      throw new Error("body too large");
    }
  }
  return Buffer.concat(chunks).toString("utf8");
}
function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}
function resolveDshHome() {
  const env = process.env.DSH_HOME;
  return env !== void 0 && env.length > 0 ? env : join3(homedir(), ".dsh");
}

// src/http/login-api.ts
function isCrossSiteRequest(req) {
  return req.headers["sec-fetch-site"] === "cross-site";
}
async function parseCredentials(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return null;
  }
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    return null;
  }
  if (typeof parsed.username !== "string" || typeof parsed.password !== "string") return null;
  return { username: parsed.username, password: parsed.password };
}
function learnRequestHost(req, hosts) {
  const host = req.headers.host;
  if (typeof host === "string" && host.length > 0) hosts.learn(host);
}
function createLoginHandler(deps) {
  return async (req, res) => {
    const creds = await parseCredentials(req);
    if (creds === null) {
      sendJson(res, 400, { error: "bad request" });
      return;
    }
    let isEmpty;
    try {
      isEmpty = await deps.users.isEmpty();
    } catch {
      sendJson(res, 503, { error: "user store unavailable" });
      return;
    }
    if (isEmpty) {
      sendJson(res, 500, { error: "no users configured" });
      return;
    }
    let record;
    try {
      record = await deps.users.verify(creds.username, creds.password);
    } catch {
      sendJson(res, 503, { error: "user store unavailable" });
      return;
    }
    if (record === void 0) {
      sendJson(res, 401, { error: "invalid credentials" });
      return;
    }
    await deps.users.touchLastLogin(record.username).catch(() => {
    });
    const session = deps.store.create(record.username, record.isAdmin);
    if (deps.autoTrust === true && deps.hosts !== void 0) learnRequestHost(req, deps.hosts);
    res.setHeader("Set-Cookie", buildCookieHeader(session.token, deps.sessionTtl));
    sendJson(res, 200, { ok: true });
  };
}
function createLogoutHandler(store) {
  return async (req, res) => {
    const token = extractSessionToken(req.headers.cookie);
    if (token !== void 0) store.revoke(token);
    res.setHeader("Set-Cookie", buildClearCookieHeader());
    res.writeHead(200);
    res.end();
  };
}
function createLogoutRedirectHandler(store) {
  return async (req, res) => {
    if (isCrossSiteRequest(req)) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("cross-site logout blocked");
      return;
    }
    const token = extractSessionToken(req.headers.cookie);
    if (token !== void 0) store.revoke(token);
    res.setHeader("Set-Cookie", buildClearCookieHeader());
    res.writeHead(302, { Location: "/login" });
    res.end();
  };
}
function createSetupHandler(deps) {
  return async (req, res) => {
    let isEmpty;
    try {
      isEmpty = await deps.users.isEmpty();
    } catch {
      sendJson(res, 503, { error: "user store unavailable" });
      return;
    }
    if (!isEmpty) {
      sendJson(res, 403, { error: "users already exist" });
      return;
    }
    const creds = await parseCredentials(req);
    if (creds === null || creds.password.length === 0) {
      sendJson(res, 400, { error: "bad request" });
      return;
    }
    let record;
    try {
      record = await deps.users.createFirstAdmin(creds.username, creds.password);
    } catch (error) {
      if (error instanceof UsersAlreadyExistError) {
        sendJson(res, 403, { error: "users already exist" });
      } else if (error instanceof CredentialStorageError) {
        sendJson(res, 503, { error: "user store unavailable" });
      } else {
        sendJson(res, 400, { error: "bad request" });
      }
      return;
    }
    await deps.users.touchLastLogin(record.username).catch(() => {
    });
    const session = deps.store.create(record.username, record.isAdmin);
    if (deps.autoTrust === true && deps.hosts !== void 0) learnRequestHost(req, deps.hosts);
    res.setHeader("Set-Cookie", buildCookieHeader(session.token, deps.sessionTtl));
    sendJson(res, 200, { ok: true });
  };
}

// src/http/admin-api.ts
function requireSession(deps, req) {
  const token = extractSessionToken(req.headers.cookie);
  return token === void 0 ? void 0 : deps.store.verify(token);
}
async function readJsonObject(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return null;
  }
  try {
    const parsed = JSON.parse(body);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}
function requireAdmin(deps, req, res) {
  const session = requireSession(deps, req);
  if (session === void 0) {
    sendJson(res, 401, { error: "authentication required" });
    return void 0;
  }
  if (!session.isAdmin) {
    sendJson(res, 403, { error: "admin required" });
    return void 0;
  }
  return session;
}
function createAdminRoutes(deps) {
  const sidebarSetting = deps.sidebarSetting;
  const me = { kind: "exact", path: "/api/auth/me", handler: async (req, res) => {
    const session = requireSession(deps, req);
    if (session === void 0) return sendJson(res, 401, { error: "authentication required" });
    const visible = sidebarSetting?.get() !== false;
    if (session.isAdmin) return sendJson(res, 200, { username: session.user, isAdmin: session.isAdmin, usersSidebarVisible: visible });
    return sendJson(res, 200, { username: session.user, isAdmin: session.isAdmin });
  } };
  const capabilitiesRoute = { kind: "exact", path: "/api/auth/capabilities", handler: async (req, res) => {
    const session = requireSession(deps, req);
    if (session === void 0) return sendJson(res, 401, { error: "authentication required" });
    return sendJson(res, 200, {
      username: session.user,
      isAdmin: session.isAdmin,
      capabilities: deriveCapabilities({ username: session.user, isAdmin: session.isAdmin })
    });
  } };
  const usersRoute = { kind: "exact", path: "/api/auth/admin/users", handler: async (req, res) => {
    if (req.method === "GET") {
      if (requireAdmin(deps, req, res) === void 0) return;
      const records = await deps.users.list();
      const online = deps.store.onlineCounts();
      return sendJson(res, 200, {
        users: records.map((record) => ({
          username: record.username,
          isAdmin: record.isAdmin,
          lastLoginAt: record.lastLoginAt ?? null,
          disabled: record.disabled === true,
          onlineSessions: online.get(record.username) ?? 0
        }))
      });
    }
    if (requireAdmin(deps, req, res) === void 0) return;
    const body = await readJsonObject(req);
    if (body === null) return sendJson(res, 400, { error: "bad request" });
    const { username, password, isAdmin } = body;
    if (typeof username !== "string" || typeof password !== "string" || password.length === 0) {
      return sendJson(res, 400, { error: "bad request" });
    }
    if (isAdmin !== void 0 && typeof isAdmin !== "boolean") return sendJson(res, 400, { error: "bad request" });
    if ((await deps.users.list()).some((u) => u.username === username)) {
      return sendJson(res, 409, { error: "user exists" });
    }
    try {
      await deps.users.create(username, password, isAdmin === true);
    } catch {
      return sendJson(res, 400, { error: "bad request" });
    }
    return sendJson(res, 201, { ok: true });
  } };
  const userPassword = { kind: "exact", path: "/api/auth/admin/users/password", handler: async (req, res) => {
    if (requireAdmin(deps, req, res) === void 0) return;
    const body = await readJsonObject(req);
    if (body === null) return sendJson(res, 400, { error: "bad request" });
    const { username, password } = body;
    if (typeof username !== "string" || typeof password !== "string" || password.length === 0) {
      return sendJson(res, 400, { error: "bad request" });
    }
    try {
      await deps.users.setPassword(username, password);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (message.includes("unknown user")) return sendJson(res, 404, { error: "unknown user" });
      return sendJson(res, 400, { error: "bad request" });
    }
    deps.store.revokeAllFor(username);
    return sendJson(res, 200, { ok: true });
  } };
  const userRemove = { kind: "exact", path: "/api/auth/admin/users/remove", handler: async (req, res) => {
    if (requireAdmin(deps, req, res) === void 0) return;
    const body = await readJsonObject(req);
    if (body === null || typeof body.username !== "string") return sendJson(res, 400, { error: "bad request" });
    const target = body.username;
    const records = await deps.users.list();
    const record = records.find((u) => u.username === target);
    if (record === void 0) return sendJson(res, 404, { error: "unknown user" });
    if (record.isAdmin && records.filter((u) => u.isAdmin).length === 1) {
      return sendJson(res, 409, { error: "cannot remove the last admin" });
    }
    await deps.users.remove(target);
    deps.store.revokeAllFor(target);
    return sendJson(res, 200, { ok: true });
  } };
  const hosts = deps.hosts;
  const hostsRoute = hosts === void 0 ? void 0 : { kind: "exact", path: "/api/auth/admin/hosts", handler: async (req, res) => {
    if (req.method === "GET") {
      if (requireAdmin(deps, req, res) === void 0) return;
      return sendJson(res, 200, { hosts: hosts.list() });
    }
    if (req.method !== "POST" && req.method !== "DELETE") {
      if (requireAdmin(deps, req, res) === void 0) return;
      return sendJson(res, 405, { error: "method not allowed" });
    }
    if (requireAdmin(deps, req, res) === void 0) return;
    const body = await readJsonObject(req);
    if (body === null || typeof body.host !== "string" || body.host.length === 0) {
      return sendJson(res, 400, { error: "bad request" });
    }
    const raw = body.host;
    if (raw.length > MAX_HOST_LENGTH || !isBareAuthority(raw)) {
      return sendJson(res, 400, { error: "invalid host" });
    }
    const canonical = hosts.canonicalize(raw);
    if (req.method === "POST") {
      const added = hosts.add(raw);
      return sendJson(res, added ? 201 : 200, { ok: true, host: canonical });
    }
    hosts.remove(canonical);
    return sendJson(res, 200, { ok: true, host: canonical });
  } };
  const userDisable = { kind: "exact", path: "/api/auth/admin/users/disable", handler: async (req, res) => {
    if (requireAdmin(deps, req, res) === void 0) return;
    const body = await readJsonObject(req);
    if (body === null || typeof body.username !== "string" || typeof body.disabled !== "boolean") {
      return sendJson(res, 400, { error: "bad request" });
    }
    const target = body.username;
    const records = await deps.users.list();
    const record = records.find((u) => u.username === target);
    if (record === void 0) return sendJson(res, 404, { error: "unknown user" });
    if (body.disabled && record.isAdmin && records.filter((u) => u.isAdmin && u.disabled !== true).length === 1) {
      return sendJson(res, 409, { error: "cannot disable the last enabled admin" });
    }
    await deps.users.setDisabled(target, body.disabled);
    if (body.disabled) deps.store.revokeAllFor(target);
    return sendJson(res, 200, { ok: true });
  } };
  const setting = deps.defaultWorkspaceSetting;
  const settingRoute = setting === void 0 ? void 0 : { kind: "exact", path: "/api/auth/admin/settings/default-workspace", handler: async (req, res) => {
    if (requireAdmin(deps, req, res) === void 0) return;
    if (req.method === "GET") return sendJson(res, 200, { enabled: setting.get() });
    if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
    const body = await readJsonObject(req);
    if (body === null || typeof body.enabled !== "boolean") return sendJson(res, 400, { error: "bad request" });
    setting.set(body.enabled);
    return sendJson(res, 200, { ok: true, enabled: setting.get() });
  } };
  const remoteSetting = deps.remoteWebUiSetting;
  const remoteSettingRoute = remoteSetting === void 0 ? void 0 : { kind: "exact", path: "/api/auth/admin/settings/remote-web-ui-compat", handler: async (req, res) => {
    if (requireAdmin(deps, req, res) === void 0) return;
    if (req.method === "GET") return sendJson(res, 200, { enabled: remoteSetting.get() });
    if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
    const body = await readJsonObject(req);
    if (body === null || typeof body.enabled !== "boolean") return sendJson(res, 400, { error: "bad request" });
    let applied = "skipped";
    if (deps.onRemoteWebUiApply !== void 0) {
      try {
        applied = await deps.onRemoteWebUiApply(body.enabled);
      } catch {
        return sendJson(res, 503, { ok: false, error: "failed to apply remote-web-ui compatibility setting" });
      }
    }
    try {
      remoteSetting.set(body.enabled);
    } catch {
      return sendJson(res, 503, { ok: false, error: "failed to persist remote-web-ui compatibility setting" });
    }
    return sendJson(res, 200, { ok: true, enabled: remoteSetting.get(), applied });
  } };
  const sidebarRoute = sidebarSetting === void 0 ? void 0 : { kind: "exact", path: "/api/auth/admin/settings/sidebar", handler: async (req, res) => {
    if (requireAdmin(deps, req, res) === void 0) return;
    if (req.method === "GET") return sendJson(res, 200, { enabled: sidebarSetting.get() });
    if (req.method !== "POST") return sendJson(res, 405, { error: "method not allowed" });
    const body = await readJsonObject(req);
    if (body === null || typeof body.enabled !== "boolean") return sendJson(res, 400, { error: "bad request" });
    sidebarSetting.set(body.enabled);
    return sendJson(res, 200, { ok: true, enabled: sidebarSetting.get() });
  } };
  const routes = [me, capabilitiesRoute, usersRoute, userPassword, userRemove, userDisable];
  if (hostsRoute !== void 0) routes.push(hostsRoute);
  if (settingRoute !== void 0) routes.push(settingRoute);
  if (remoteSettingRoute !== void 0) routes.push(remoteSettingRoute);
  if (sidebarRoute !== void 0) routes.push(sidebarRoute);
  return routes;
}

// src/http/login-i18n.ts
var LOGIN_LOCALES = ["zh", "en", "ru"];
var TEXT = {
  "\u591A\u7528\u6237\u767B\u5F55\u7F51\u5173\uFF0C\u800C\u8FD9\u9053\u95E8\u672C\u8EAB\u4E5F\u662F\u4E00\u4E2A\u63D2\u4EF6\u3002": {
    en: "A multi-user login gateway, and this gate is itself a plugin.",
    ru: "\u041C\u043D\u043E\u0433\u043E\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0439 \u0432\u0445\u043E\u0434, \u0438 \u044D\u0442\u0430 \u0434\u0432\u0435\u0440\u044C \u0441\u0430\u043C\u0430 \u044F\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u043F\u043B\u0430\u0433\u0438\u043D\u043E\u043C."
  },
  "DSH \u7684 Web GUI \u6309\u300C\u5355\u7528\u6237\u3001localhost\u300D\u8BBE\u8BA1\u2014\u2014\u4E00\u65E6\u66B4\u9732\u5230\u7F51\u7EDC\uFF0C\u4EFB\u4F55\u4EBA\u90FD\u80FD\u6253\u5F00\u5B83\u3002dsh-login \u52A0\u4E00\u9053\u767B\u5F55\u5899\uFF0C\u628A\u5B83\u53D8\u6210\u5B89\u5168\u7684\u591A\u7528\u6237\u90E8\u7F72\u3002": {
    en: "The DSH Web GUI was designed for a single user on localhost. Once exposed to the network, anyone could open it. dsh-login adds a login wall and turns it into a secure multi-user deployment.",
    ru: "Web GUI DSH \u0441\u043E\u0437\u0434\u0430\u043D \u0434\u043B\u044F \u043E\u0434\u043D\u043E\u0433\u043E \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F \u043D\u0430 localhost. \u041F\u043E\u0441\u043B\u0435 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438 \u0432 \u0441\u0435\u0442\u0438 \u0435\u0433\u043E \u043C\u043E\u0433 \u043E\u0442\u043A\u0440\u044B\u0442\u044C \u043A\u0442\u043E \u0443\u0433\u043E\u0434\u043D\u043E. dsh-login \u0434\u043E\u0431\u0430\u0432\u043B\u044F\u0435\u0442 \u0441\u0442\u0435\u043D\u0443 \u0430\u0432\u0442\u043E\u0440\u0438\u0437\u0430\u0446\u0438\u0438 \u0438 \u043F\u0440\u0435\u0432\u0440\u0430\u0449\u0430\u0435\u0442 \u0435\u0433\u043E \u0432 \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E\u0435 \u043C\u043D\u043E\u0433\u043E\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u0441\u043A\u043E\u0435 \u0440\u0430\u0437\u0432\u0451\u0440\u0442\u044B\u0432\u0430\u043D\u0438\u0435."
  },
  "\u767B\u5F55\u5899": { en: "Login wall", ru: "\u0421\u0442\u0435\u043D\u0430 \u0430\u0432\u0442\u043E\u0440\u0438\u0437\u0430\u0446\u0438\u0438" },
  "\u9875\u9762\u3001\u9759\u6001\u8D44\u6E90\u3001API \u4E0E WebSocket \u5168\u90E8\u8981\u6C42\u6709\u6548\u4F1A\u8BDD\uFF0C\u672A\u767B\u5F55\u4E00\u5F8B\u56DE\u5230\u8FD9\u9053\u95E8": {
    en: "Pages, static resources, the API and WebSockets all require a valid session; unauthenticated visitors return to this gate",
    ru: "\u0421\u0442\u0440\u0430\u043D\u0438\u0446\u044B, \u0441\u0442\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u0440\u0435\u0441\u0443\u0440\u0441\u044B, API \u0438 WebSocket \u0442\u0440\u0435\u0431\u0443\u044E\u0442 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u0443\u044E \u0441\u0435\u0441\u0441\u0438\u044E; \u0431\u0435\u0437 \u043D\u0435\u0451 \u0432\u0441\u0435 \u0432\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u044E\u0442\u0441\u044F \u0441\u044E\u0434\u0430"
  },
  "\u4F1A\u8BDD\u9694\u79BB": { en: "Session isolation", ru: "\u0418\u0437\u043E\u043B\u044F\u0446\u0438\u044F \u0441\u0435\u0441\u0441\u0438\u0439" },
  "\u666E\u901A\u7528\u6237\u53EA\u770B\u5230\u81EA\u5DF1\u7684\u5BF9\u8BDD\u3001\u5B50\u4EE3\u7406\u4E0E\u5DE5\u4F5C\u533A\uFF1B\u51ED\u636E\u3001\u5BBF\u4E3B\u8BBE\u7F6E\u7B49\u7BA1\u7406\u57DF\u6574\u4F53\u7981\u7528": {
    en: "Regular users see only their own conversations, subagents and workspaces; credentials, host settings and other admin areas are disabled",
    ru: "\u041E\u0431\u044B\u0447\u043D\u044B\u0435 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0438 \u0432\u0438\u0434\u044F\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0441\u0432\u043E\u0438 \u0434\u0438\u0430\u043B\u043E\u0433\u0438, \u0441\u0443\u0431\u0430\u0433\u0435\u043D\u0442\u043E\u0432 \u0438 \u0440\u0430\u0431\u043E\u0447\u0438\u0435 \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0430; \u0443\u0447\u0451\u0442\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435, \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0445\u043E\u0441\u0442\u0430 \u0438 \u0434\u0440\u0443\u0433\u0438\u0435 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u0438\u0432\u043D\u044B\u0435 \u043E\u0431\u043B\u0430\u0441\u0442\u0438 \u0437\u0430\u043F\u0440\u0435\u0449\u0435\u043D\u044B"
  },
  "\u7528\u6237\u7BA1\u7406": { en: "User management", ru: "\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F\u043C\u0438" },
  "\u7BA1\u7406\u5458\u5728 \u8BBE\u7F6E \u2192 \u7528\u6237\u7BA1\u7406 \u65B0\u5EFA\u3001\u91CD\u7F6E\u5BC6\u7801\u3001\u7981\u7528\u3001\u5220\u9664\uFF0C\u64CD\u4F5C\u7ACB\u5373\u540A\u9500\u8BE5\u7528\u6237\u7684\u4F1A\u8BDD": {
    en: "Administrators create users, reset passwords, disable and remove accounts in Settings \u2192 User management; changes immediately revoke that user's sessions",
    ru: "\u0410\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440 \u0441\u043E\u0437\u0434\u0430\u0451\u0442 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439, \u0441\u0431\u0440\u0430\u0441\u044B\u0432\u0430\u0435\u0442 \u043F\u0430\u0440\u043E\u043B\u0438, \u043E\u0442\u043A\u043B\u044E\u0447\u0430\u0435\u0442 \u0438 \u0443\u0434\u0430\u043B\u044F\u0435\u0442 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u044B \u0432 \u0440\u0430\u0437\u0434\u0435\u043B\u0435 \xAB\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u2192 \u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F\u043C\u0438\xBB; \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u043D\u0435\u043C\u0435\u0434\u043B\u0435\u043D\u043D\u043E \u043E\u0442\u0437\u044B\u0432\u0430\u044E\u0442 \u0438\u0445 \u0441\u0435\u0441\u0441\u0438\u0438"
  },
  "\u8FDC\u7A0B\u53CB\u597D": { en: "Remote friendly", ru: "\u0423\u0434\u0430\u043B\u0451\u043D\u043D\u044B\u0439 \u0434\u043E\u0441\u0442\u0443\u043F" },
  "frp\u3001\u96A7\u9053\u6216\u5C40\u57DF\u7F51\u8BBF\u95EE\uFF0C\u767B\u5F55\u4E00\u6B21\u5373\u81EA\u52A8\u4FE1\u4EFB\u4E3B\u673A\uFF0C\u65E0\u9700\u624B\u52A8\u6539\u914D\u7F6E": {
    en: "frp, tunnels or LAN access: one successful login automatically trusts the host, with no manual configuration",
    ru: "\u0414\u043E\u0441\u0442\u0443\u043F \u0447\u0435\u0440\u0435\u0437 frp, \u0442\u0443\u043D\u043D\u0435\u043B\u0438 \u0438\u043B\u0438 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u0443\u044E \u0441\u0435\u0442\u044C: \u043F\u043E\u0441\u043B\u0435 \u043F\u0435\u0440\u0432\u043E\u0433\u043E \u0432\u0445\u043E\u0434\u0430 \u0445\u043E\u0441\u0442 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438 \u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0441\u044F \u0434\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u043C, \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430 \u0432\u0440\u0443\u0447\u043D\u0443\u044E \u043D\u0435 \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F"
  },
  "\u5BC6\u7801\u4EE5 scrypt \u54C8\u5E0C\u5B58\u50A8\uFF0C\u4F1A\u8BDD Cookie \u4E3A HttpOnly\uFF0C\u91CD\u542F\u540E\u767B\u5F55\u4F9D\u7136\u6709\u6548\u3002": {
    en: "Passwords are stored as scrypt hashes, session cookies are HttpOnly, and sign-in persists across restarts.",
    ru: "\u041F\u0430\u0440\u043E\u043B\u0438 \u0445\u0440\u0430\u043D\u044F\u0442\u0441\u044F \u0432 \u0432\u0438\u0434\u0435 scrypt-\u0445\u0435\u0448\u0435\u0439, cookie \u0441\u0435\u0441\u0441\u0438\u0439 \u2014 HttpOnly, \u0432\u0445\u043E\u0434 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 \u043F\u0435\u0440\u0435\u0437\u0430\u043F\u0443\u0441\u043A\u0430."
  },
  "dsh-login \u5DF2\u52A0\u8F7D": { en: "dsh-login loaded", ru: "dsh-login \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043D" },
  "DSH \u767B\u5F55": { en: "DSH sign-in", ru: "\u0412\u0445\u043E\u0434 \u0432 DSH" },
  "\u767B\u5F55 DSH": { en: "Sign in to DSH", ru: "\u0412\u043E\u0439\u0442\u0438 \u0432 DSH" },
  "\u591A\u7528\u6237\u7F51\u5173\uFF1A\u6BCF\u4EBA\u72EC\u7ACB\u4F1A\u8BDD\uFF0C\u6743\u9650\u5404\u5F52\u5176\u4F4D\u3002": {
    en: "A multi-user gateway: separate sessions and permissions for everyone.",
    ru: "\u041C\u043D\u043E\u0433\u043E\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0439 \u0448\u043B\u044E\u0437: \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0435 \u0441\u0435\u0441\u0441\u0438\u0438 \u0438 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u044F \u0434\u043B\u044F \u043A\u0430\u0436\u0434\u043E\u0433\u043E."
  },
  "\u7528\u6237\u540D": { en: "Username", ru: "\u0418\u043C\u044F \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F" },
  "\u5BC6\u7801": { en: "Password", ru: "\u041F\u0430\u0440\u043E\u043B\u044C" },
  "\u767B\u5F55": { en: "Sign in", ru: "\u0412\u043E\u0439\u0442\u0438" },
  "\u9A8C\u8BC1\u4E2D\u2026": { en: "Signing in\u2026", ru: "\u0412\u0445\u043E\u0434\u2026" },
  "\u7528\u6237\u540D\u6216\u5BC6\u7801\u9519\u8BEF": { en: "Incorrect username or password", ru: "\u041D\u0435\u0432\u0435\u0440\u043D\u043E\u0435 \u0438\u043C\u044F \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F \u0438\u043B\u0438 \u043F\u0430\u0440\u043E\u043B\u044C" },
  "\u8BF7\u6C42\u65E0\u6548": { en: "Invalid request", ru: "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0437\u0430\u043F\u0440\u043E\u0441" },
  "\u5C1A\u672A\u521B\u5EFA\u4EFB\u4F55\u7528\u6237\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u5B8C\u6210\u521D\u59CB\u5316": {
    en: "No users have been created yet. Refresh the page to complete setup",
    ru: "\u041F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0438 \u0435\u0449\u0451 \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u043D\u044B. \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u0435 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443, \u0447\u0442\u043E\u0431\u044B \u0437\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u043F\u0435\u0440\u0432\u043E\u043D\u0430\u0447\u0430\u043B\u044C\u043D\u0443\u044E \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0443"
  },
  "\u672A\u77E5\u9519\u8BEF": { en: "Unknown error", ru: "\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u043E\u0448\u0438\u0431\u043A\u0430" },
  "\u7F51\u7EDC\u9519\u8BEF\uFF0C\u8BF7\u91CD\u8BD5": { en: "Network error, please try again", ru: "\u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u0435\u0442\u0438, \u043F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437" },
  "DSH \u521D\u59CB\u5316": { en: "DSH setup", ru: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430 DSH" },
  "\u521D\u59CB\u5316 DSH": { en: "Set up DSH", ru: "\u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C DSH" },
  "\u521B\u5EFA\u7B2C\u4E00\u4E2A\u8D26\u6237\uFF0C\u5B83\u5C06\u81EA\u52A8\u6210\u4E3A\u7BA1\u7406\u5458\u3002": {
    en: "Create the first account; it will automatically become the administrator.",
    ru: "\u0421\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u043F\u0435\u0440\u0432\u044B\u0439 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u2014 \u043E\u043D \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438 \u0441\u0442\u0430\u043D\u0435\u0442 \u0430\u0434\u043C\u0438\u043D\u0438\u0441\u0442\u0440\u0430\u0442\u043E\u0440\u043E\u043C."
  },
  "\u8BBE\u7F6E\u5BC6\u7801": { en: "Set a password", ru: "\u0417\u0430\u0434\u0430\u0439\u0442\u0435 \u043F\u0430\u0440\u043E\u043B\u044C" },
  "\u786E\u8BA4\u5BC6\u7801": { en: "Confirm password", ru: "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0435 \u043F\u0430\u0440\u043E\u043B\u044C" },
  "\u521B\u5EFA\u8D26\u6237": { en: "Create account", ru: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442" },
  "\u521B\u5EFA\u4E2D\u2026": { en: "Creating\u2026", ru: "\u0421\u043E\u0437\u0434\u0430\u043D\u0438\u0435\u2026" },
  "\u7528\u6237\u540D\u4E0D\u80FD\u4E3A\u7A7A": { en: "Username is required", ru: "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0438\u043C\u044F \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F" },
  "\u5BC6\u7801\u4E0D\u80FD\u4E3A\u7A7A": { en: "Password is required", ru: "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043F\u0430\u0440\u043E\u043B\u044C" },
  "\u4E24\u6B21\u8F93\u5165\u7684\u5BC6\u7801\u4E0D\u4E00\u81F4": { en: "The passwords do not match", ru: "\u041F\u0430\u0440\u043E\u043B\u0438 \u043D\u0435 \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u044E\u0442" },
  "\u521D\u59CB\u5316\u5DF2\u5B8C\u6210\uFF0C\u8BF7\u76F4\u63A5\u767B\u5F55": { en: "Setup is already complete. Please sign in", ru: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430 \u0443\u0436\u0435 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430. \u0412\u043E\u0439\u0434\u0438\u0442\u0435" },
  "\u8BF7\u6C42\u65E0\u6548\uFF08\u7528\u6237\u540D\u9650\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\u548C\u8FDE\u5B57\u7B26\uFF0C\u6700\u957F 32 \u4F4D\uFF0C\u6216\u6709\u6548\u90AE\u7BB1\u5730\u5740\uFF09": {
    en: "Invalid request (usernames may contain letters, digits, underscores and hyphens, up to 32 characters, or be a valid email address)",
    ru: "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0437\u0430\u043F\u0440\u043E\u0441 (\u0438\u043C\u044F \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044F \u043C\u043E\u0436\u0435\u0442 \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u0431\u0443\u043A\u0432\u044B, \u0446\u0438\u0444\u0440\u044B, \u043F\u043E\u0434\u0447\u0451\u0440\u043A\u0438\u0432\u0430\u043D\u0438\u044F \u0438 \u0434\u0435\u0444\u0438\u0441\u044B, \u043C\u0430\u043A\u0441\u0438\u043C\u0443\u043C 32 \u0441\u0438\u043C\u0432\u043E\u043B\u0430, \u0438\u043B\u0438 \u0431\u044B\u0442\u044C \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u043C \u0430\u0434\u0440\u0435\u0441\u043E\u043C \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u043E\u0439 \u043F\u043E\u0447\u0442\u044B)"
  }
};
function normalizeLoginLocale(value) {
  if (!value) return void 0;
  const base = value.trim().toLowerCase().split(/[-_]/, 1)[0];
  return LOGIN_LOCALES.find((locale) => locale === base);
}
function negotiateLoginLocale(header) {
  const ranked = (header ?? "").split(",").map((candidate, index) => {
    const [tag, ...params] = candidate.split(";");
    let quality = 1;
    for (const param of params) {
      const [name2, value] = param.split("=");
      if (name2?.trim().toLowerCase() !== "q") continue;
      const parsed = Number(value);
      if (Number.isFinite(parsed)) quality = parsed;
    }
    return { tag: tag ?? "", quality, index };
  }).filter((candidate) => candidate.quality > 0).sort((a, b) => b.quality - a.quality || a.index - b.index);
  for (const candidate of ranked) {
    const locale = normalizeLoginLocale(candidate.tag);
    if (locale) return locale;
  }
  return "zh";
}
function localized(source, locale) {
  const entry = TEXT[source];
  return locale === "zh" ? source : entry?.[locale] ?? entry?.en ?? source;
}
function localizeLoginPage(html, locale) {
  let out = html;
  const sources = Object.keys(TEXT).sort((a, b) => b.length - a.length);
  for (const source of sources) out = out.replaceAll(source, localized(source, locale));
  return out.replace('<html lang="zh-CN">', `<html lang="${locale === "zh" ? "zh-CN" : locale}" data-locale="${locale}">`);
}
var LOGIN_I18N_SCRIPT = `
(function () {
  var dictionaries = ${JSON.stringify(TEXT)};
  var reverse = {};
  Object.keys(dictionaries).forEach(function (source) {
    reverse[source] = source;
    reverse[dictionaries[source].en] = source;
    reverse[dictionaries[source].ru] = source;
  });
  var select = document.getElementById('locale');
  var lang = document.documentElement.dataset.locale || 'zh';
  try {
    var saved = localStorage.getItem('dsh-login.locale');
    var fromUrl = new URLSearchParams(location.search).get('lang');
    if (fromUrl === 'zh' || fromUrl === 'en' || fromUrl === 'ru') lang = fromUrl;
    else if (saved === 'zh' || saved === 'en' || saved === 'ru') lang = saved;
  } catch (_) {}

  function translate(source) {
    source = reverse[source] || source;
    var entry = dictionaries[source];
    if (!entry) return source;
    return lang === 'zh' ? source : entry[lang] || entry.en || source;
  }

  function applyLocale(next, persist) {
    lang = next;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
    document.documentElement.dataset.locale = lang;
    if (select) select.value = lang;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var tag = node.parentElement && node.parentElement.tagName;
        return tag === 'SCRIPT' || tag === 'STYLE' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    while (walker.nextNode()) {
      var node = walker.currentNode;
      var source = reverse[node.nodeValue.trim()];
      if (source) node.nodeValue = translate(source);
    }
    document.querySelectorAll('[placeholder]').forEach(function (el) {
      var source = reverse[el.getAttribute('placeholder')];
      if (source) el.setAttribute('placeholder', translate(source));
    });
    var titleSource = reverse[document.title];
    if (titleSource) document.title = translate(titleSource);
    if (persist) {
      try { localStorage.setItem('dsh-login.locale', lang); } catch (_) {}
      var url = new URL(location.href);
      url.searchParams.set('lang', lang);
      history.replaceState(null, '', url);
    }
  }

  window.dshLoginTranslate = translate;
  if (select) select.addEventListener('change', function () { applyLocale(select.value, true); });
  applyLocale(lang, false);
})();
`;
var LOGIN_LOCALE_SELECT = `
        <div class="field">
          <select id="locale" aria-label="Language" style="width:100%;padding:12px 14px;border:1px solid var(--lt-line);border-radius:10px;background:var(--lt-inset);color:var(--lt-text);font:inherit;margin-bottom:12px">
            <option value="zh">\u4E2D\u6587</option>
            <option value="en">English</option>
            <option value="ru">\u0420\u0443\u0441\u0441\u043A\u0438\u0439</option>
          </select>
        </div>`;

// src/http/login-page.ts
var BOARD_JS = `
    (function () {
      var reduce = window.matchMedia
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var board = document.getElementById('board');
      var pane = document.getElementById('paneDark');
      var CELL = 72, SIZE = 56;

      function layout() {
        board.innerHTML = '';
        var W = pane.clientWidth, H = pane.clientHeight;
        var cols = Math.ceil(W / CELL);
        var rows = Math.ceil(H / CELL);
        var count = Math.min(18, Math.max(8, Math.round(cols * rows * 0.04)));
        var picks = {};
        var placed = 0, guard = 0;
        while (placed < count && guard++ < cols * rows * 4) {
          var c = Math.floor(Math.random() * cols);
          var r = Math.floor(Math.random() * rows);
          var x = c * CELL + (CELL - SIZE) / 2;
          var y = r * CELL + (CELL - SIZE) / 2;
          // keep the space behind the text block clean
          if (x < 520 && y > H * 0.18 && y < H * 0.82) continue;
          var key = c + ':' + r;
          if (picks[key]) continue;
          picks[key] = true;
          var t = document.createElement('div');
          t.className = 'tile' + (Math.random() < 0.35 ? ' tile--lit' : '');
          t.style.left = x + 'px';
          t.style.top = y + 'px';
          t.style.setProperty('--d', (placed * 45) + 'ms');
          if (!reduce && Math.random() < 0.4) {
            t.style.setProperty('--breath-delay', (6 + Math.random() * 16) + 's');
          }
          board.appendChild(t);
          placed++;
        }
      }

      var tm;
      window.addEventListener('resize', function () {
        clearTimeout(tm);
        tm = setTimeout(layout, 200);
      });
      layout();
    })();
`;
var BASE_CSS = `
    :root {
      --bg: #0f1420;
      --panel: #151b2c;
      --inset: #0d1220;
      --line: #262f47;
      --line-soft: #1c2438;
      --text: #e8ebf4;
      --muted: #97a0b6;
      --accent: #6f9bff;
      --accent-soft: rgba(111, 155, 255, 0.14);
      --ok: #46d19a;
      --lt-bg: #f3f5fa;
      --lt-card: #ffffff;
      --lt-line: #e1e6f1;
      --lt-inset: #f6f8fc;
      --lt-text: #1d2536;
      --lt-muted: #67718c;
      --danger: #d64545;
    }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI",
        "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      min-height: 100vh;
    }

    .split {
      display: flex;
      min-height: 100vh;
    }
    .pane { flex: 1 1 50%; position: relative; }

    /* ---- left: the dark DSH side ---- */
    .pane--dark {
      flex-basis: 53%;
      background: var(--bg);
      overflow: hidden;
    }
    .board-bg {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background-image:
        linear-gradient(var(--line-soft) 1px, transparent 1px),
        linear-gradient(90deg, var(--line-soft) 1px, transparent 1px);
      background-size: 72px 72px;
      opacity: 0.35;
    }
    .board-bg::after {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(
        ellipse 90% 80% at 30% 50%,
        transparent 30%, var(--bg) 100%
      );
    }
    #board { position: absolute; inset: 0; pointer-events: none; }
    .tile {
      position: absolute;
      width: 56px;
      height: 56px;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: rgba(21, 27, 44, 0.55);
      opacity: 0;
      animation: tileIn 0.6s ease both;
      animation-delay: var(--d, 0ms);
    }
    .tile--lit {
      border-color: rgba(111, 155, 255, 0.45);
      background: var(--accent-soft);
      animation: tileIn 0.6s ease both, breath 7s ease-in-out infinite;
      animation-delay: var(--d, 0ms), var(--breath-delay, 4s);
    }
    .tile--lit::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      width: 6px;
      height: 6px;
      margin: -3px 0 0 -3px;
      border-radius: 50%;
      background: var(--accent);
      opacity: 0.8;
    }
    @keyframes tileIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 0.9; transform: none; }
    }
    @keyframes breath {
      0%, 100% { box-shadow: 0 0 0 0 rgba(111, 155, 255, 0); }
      50% { box-shadow: 0 0 22px 0 rgba(111, 155, 255, 0.16); }
    }

    .pane-content {
      position: relative;
      height: 100%;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: 48px 60px;
      max-width: 560px;
      animation: rise 0.55s cubic-bezier(0.22, 0.8, 0.36, 1) both;
    }
    @keyframes rise {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: none; }
    }

    .brand-row {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand-row svg { flex: none; }
    .brand-row .wordmark {
      font-size: 2.35rem;
      font-weight: 750;
      letter-spacing: 0.02em;
      line-height: 1;
    }
    .kicker {
      margin-top: 16px;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--accent);
      letter-spacing: 0.01em;
    }
    .lead {
      margin-top: 10px;
      font-size: 0.88rem;
      color: var(--muted);
      line-height: 1.75;
      max-width: 26em;
    }

    .features {
      list-style: none;
      margin-top: 44px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .features li {
      display: flex;
      align-items: flex-start;
      gap: 14px;
    }
    .features li i {
      flex: none;
      width: 9px;
      height: 9px;
      margin-top: 5px;
      border-radius: 2.5px;
      background: var(--accent-soft);
      border: 1px solid rgba(111, 155, 255, 0.5);
    }
    .features li b {
      display: block;
      font-size: 0.92rem;
      font-weight: 600;
      color: var(--text);
      margin-bottom: 3px;
    }
    .features li span {
      display: block;
      font-size: 0.78rem;
      color: var(--muted);
      line-height: 1.6;
    }

    .footnote {
      position: absolute;
      left: 60px;
      bottom: 56px;
      font-size: 0.7rem;
      color: #6b7490;
      line-height: 1.6;
    }
    .loaded {
      position: absolute;
      left: 60px;
      bottom: 30px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.7rem;
      color: #6b7490;
    }
    .loaded i {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--ok);
      box-shadow: 0 0 6px rgba(70, 209, 154, 0.55);
    }

    /* ---- right: the light form side ---- */
    .pane--light {
      background: var(--lt-bg);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 40px 32px;
    }
    /* soft blue glow seating the card */
    .pane--light::after {
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(
        ellipse 55% 48% at 50% 46%,
        rgba(111, 155, 255, 0.09), transparent 70%
      );
    }

    /* ghost plugin tiles: the board's quiet echoes on this side */
    .ghost {
      position: absolute;
      width: 46px;
      height: 46px;
      border: 1px solid #dfe5f0;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.7);
      pointer-events: none;
      animation: rise 0.7s cubic-bezier(0.22, 0.8, 0.36, 1) both;
    }
    .ghost--g1 { top: 11%; left: 13%; animation-delay: 320ms; }
    .ghost--g2 { bottom: 13%; right: 11%; animation-delay: 420ms; }
    .ghost--g3 {
      top: 15%;
      right: 15%;
      border-color: rgba(111, 155, 255, 0.4);
      background: #eef2fd;
      animation-delay: 520ms;
    }
    .ghost--g3::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      width: 5px;
      height: 5px;
      margin: -2.5px 0 0 -2.5px;
      border-radius: 50%;
      background: var(--accent);
      opacity: 0.7;
    }

    /* free plugin slots, top-right: one is taken */
    .slots {
      position: absolute;
      top: 26px;
      right: 30px;
      display: flex;
      gap: 7px;
      pointer-events: none;
      animation: rise 0.7s cubic-bezier(0.22, 0.8, 0.36, 1) both;
      animation-delay: 600ms;
    }
    .slots span {
      width: 9px;
      height: 9px;
      border: 1px solid #cdd6e6;
      border-radius: 3px;
    }
    .slots span:first-child {
      background: var(--accent);
      border-color: var(--accent);
      opacity: 0.75;
    }

    .card {
      position: relative;
      z-index: 1;
      width: 372px;
      max-width: 100%;
      background: var(--lt-card);
      border: 1px solid var(--lt-line);
      border-radius: 16px;
      padding: 34px 34px 30px;
      box-shadow: 0 14px 36px rgba(23, 32, 55, 0.08);
      animation: rise 0.55s cubic-bezier(0.22, 0.8, 0.36, 1) both;
      animation-delay: 130ms;
    }
    .card h1 {
      font-size: 1.3rem;
      font-weight: 650;
      color: var(--lt-text);
      margin-bottom: 6px;
    }
    .card .subtitle {
      font-size: 0.82rem;
      color: var(--lt-muted);
      line-height: 1.6;
      margin-bottom: 20px;
    }
    .field { margin-bottom: 14px; }
    .card input[type="text"], .card input[type="password"] {
      width: 100%;
      padding: 11px 14px;
      background: var(--lt-inset);
      border: 1px solid var(--lt-line);
      border-radius: 9px;
      color: var(--lt-text);
      font-size: 0.95rem;
      outline: none;
      transition: border-color 0.15s;
    }
    .card input::placeholder { color: #9aa3b8; }
    .card input[type="text"]:focus,
    .card input[type="password"]:focus {
      border-color: var(--accent);
    }
    .card input:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 1px;
    }
    .card button[type="submit"] {
      width: 100%;
      padding: 11px;
      margin-top: 4px;
      background: var(--accent);
      border: none;
      border-radius: 9px;
      color: #fff;
      font-size: 0.95rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s;
    }
    .card button[type="submit"]:hover { background: #5d8dfe; }
    .card button[type="submit"]:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    .card button[type="submit"]:disabled {
      background: #b6c4e4;
      cursor: not-allowed;
    }
    .error {
      color: var(--danger);
      font-size: 0.82rem;
      min-height: 1.3em;
      margin-bottom: 10px;
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
      .tile { opacity: 0.9; }
    }

    /* ---- narrow screens: dark story stacks on top of the form ---- */
    @media (max-width: 880px) {
      .split { flex-direction: column; }
      .pane--dark { flex-basis: auto; overflow: visible; }
      .pane-content {
        min-height: 0;
        padding: 36px 28px 30px;
      }
      .features { margin-top: 28px; gap: 14px; }
      .footnote { position: static; margin-top: 24px; }
      .loaded { position: static; margin-top: 10px; }
      .tile { display: none; }
      .pane--light { padding: 36px 24px 44px; }
      .ghost, .slots { display: none; }
    }
`;
var PLUG_SVG = `
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none"
        stroke="var(--accent)" stroke-width="1.8" stroke-linecap="round"
        stroke-linejoin="round" aria-hidden="true">
        <path d="M9 7V3" /><path d="M15 7V3" />
        <path d="M7 7h10v4a5 5 0 0 1-5 5 5 5 0 0 1-5-5V7z" />
        <path d="M12 16v5" />
      </svg>`;
function renderPage(opts, locale = "zh") {
  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${opts.title}</title>
  <style>${BASE_CSS}</style>
</head>
<body>
  <main class="split">
    <section class="pane pane--dark" id="paneDark">
      <div class="board-bg" aria-hidden="true"></div>
      <div id="board" aria-hidden="true"></div>
      <div class="pane-content">
        <header class="brand">
          <div class="brand-row">${PLUG_SVG}<div class="wordmark">DSH</div></div>
          <p class="kicker">\u591A\u7528\u6237\u767B\u5F55\u7F51\u5173\uFF0C\u800C\u8FD9\u9053\u95E8\u672C\u8EAB\u4E5F\u662F\u4E00\u4E2A\u63D2\u4EF6\u3002</p>
          <p class="lead">DSH \u7684 Web GUI \u6309\u300C\u5355\u7528\u6237\u3001localhost\u300D\u8BBE\u8BA1\u2014\u2014\u4E00\u65E6\u66B4\u9732\u5230\u7F51\u7EDC\uFF0C\u4EFB\u4F55\u4EBA\u90FD\u80FD\u6253\u5F00\u5B83\u3002dsh-login \u52A0\u4E00\u9053\u767B\u5F55\u5899\uFF0C\u628A\u5B83\u53D8\u6210\u5B89\u5168\u7684\u591A\u7528\u6237\u90E8\u7F72\u3002</p>
        </header>
        <ul class="features">
          <li><i></i><div><b>\u767B\u5F55\u5899</b><span>\u9875\u9762\u3001\u9759\u6001\u8D44\u6E90\u3001API \u4E0E WebSocket \u5168\u90E8\u8981\u6C42\u6709\u6548\u4F1A\u8BDD\uFF0C\u672A\u767B\u5F55\u4E00\u5F8B\u56DE\u5230\u8FD9\u9053\u95E8</span></div></li>
          <li><i></i><div><b>\u4F1A\u8BDD\u9694\u79BB</b><span>\u666E\u901A\u7528\u6237\u53EA\u770B\u5230\u81EA\u5DF1\u7684\u5BF9\u8BDD\u3001\u5B50\u4EE3\u7406\u4E0E\u5DE5\u4F5C\u533A\uFF1B\u51ED\u636E\u3001\u5BBF\u4E3B\u8BBE\u7F6E\u7B49\u7BA1\u7406\u57DF\u6574\u4F53\u7981\u7528</span></div></li>
          <li><i></i><div><b>\u7528\u6237\u7BA1\u7406</b><span>\u7BA1\u7406\u5458\u5728 \u8BBE\u7F6E \u2192 \u7528\u6237\u7BA1\u7406 \u65B0\u5EFA\u3001\u91CD\u7F6E\u5BC6\u7801\u3001\u7981\u7528\u3001\u5220\u9664\uFF0C\u64CD\u4F5C\u7ACB\u5373\u540A\u9500\u8BE5\u7528\u6237\u7684\u4F1A\u8BDD</span></div></li>
          <li><i></i><div><b>\u8FDC\u7A0B\u53CB\u597D</b><span>frp\u3001\u96A7\u9053\u6216\u5C40\u57DF\u7F51\u8BBF\u95EE\uFF0C\u767B\u5F55\u4E00\u6B21\u5373\u81EA\u52A8\u4FE1\u4EFB\u4E3B\u673A\uFF0C\u65E0\u9700\u624B\u52A8\u6539\u914D\u7F6E</span></div></li>
        </ul>
      </div>
      <div class="footnote">\u5BC6\u7801\u4EE5 scrypt \u54C8\u5E0C\u5B58\u50A8\uFF0C\u4F1A\u8BDD Cookie \u4E3A HttpOnly\uFF0C\u91CD\u542F\u540E\u767B\u5F55\u4F9D\u7136\u6709\u6548\u3002</div>
      <div class="loaded"><i></i>dsh-login \u5DF2\u52A0\u8F7D</div>
    </section>
    <section class="pane pane--light">
      <div class="ghost ghost--g1" aria-hidden="true"></div>
      <div class="ghost ghost--g2" aria-hidden="true"></div>
      <div class="ghost ghost--g3" aria-hidden="true"></div>
      <div class="slots" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
      <div class="card">
        <h1>${opts.heading}</h1>
        <div class="subtitle">${opts.subtitle}</div>
        <div class="error" id="error" role="alert"></div>
        <form id="authForm">${LOGIN_LOCALE_SELECT}${opts.fields}</form>
      </div>
    </section>
  </main>
  <script>${opts.script}</script>
  <script>${BOARD_JS}</script>
</body>
</html>`;
  const localized2 = localizeLoginPage(html, locale);
  return localized2.replace("</body>", `<script>${LOGIN_I18N_SCRIPT}</script>
</body>`);
}
function renderLoginPage(locale = "zh") {
  return renderPage({
    title: "DSH \u767B\u5F55",
    heading: "\u767B\u5F55 DSH",
    subtitle: "\u591A\u7528\u6237\u7F51\u5173\uFF1A\u6BCF\u4EBA\u72EC\u7ACB\u4F1A\u8BDD\uFF0C\u6743\u9650\u5404\u5F52\u5176\u4F4D\u3002",
    fields: `
        <div class="field">
          <input type="text" name="username" id="username" placeholder="\u7528\u6237\u540D"
            autocomplete="username" autofocus required>
        </div>
        <div class="field">
          <input type="password" name="password" id="password" placeholder="\u5BC6\u7801"
            autocomplete="current-password" required>
        </div>
        <button type="submit" id="submit">\u767B\u5F55</button>`,
    script: `
    var form = document.getElementById('authForm');
    var username = document.getElementById('username');
    var password = document.getElementById('password');
    var error = document.getElementById('error');
    var submit = document.getElementById('submit');

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      error.textContent = window.dshLoginTranslate('');
      submit.disabled = true;
      submit.textContent = window.dshLoginTranslate('\u9A8C\u8BC1\u4E2D\u2026');
      try {
        var res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username.value, password: password.value }),
        });
        if (res.ok) {
          window.location = '/';
        } else if (res.status === 401) {
          error.textContent = window.dshLoginTranslate('\u7528\u6237\u540D\u6216\u5BC6\u7801\u9519\u8BEF');
          password.value = '';
          password.focus();
        } else if (res.status === 400) {
          error.textContent = window.dshLoginTranslate('\u8BF7\u6C42\u65E0\u6548');
        } else if (res.status === 500) {
          error.textContent = window.dshLoginTranslate('\u5C1A\u672A\u521B\u5EFA\u4EFB\u4F55\u7528\u6237\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u5B8C\u6210\u521D\u59CB\u5316');
        } else {
          error.textContent = window.dshLoginTranslate('\u672A\u77E5\u9519\u8BEF');
        }
      } catch (err) {
        error.textContent = window.dshLoginTranslate('\u7F51\u7EDC\u9519\u8BEF\uFF0C\u8BF7\u91CD\u8BD5');
      } finally {
        submit.disabled = false;
        submit.textContent = window.dshLoginTranslate('\u767B\u5F55');
      }
    });`
  }, locale);
}
function renderSetupPage(locale = "zh") {
  return renderPage({
    title: "DSH \u521D\u59CB\u5316",
    heading: "\u521D\u59CB\u5316 DSH",
    subtitle: "\u521B\u5EFA\u7B2C\u4E00\u4E2A\u8D26\u6237\uFF0C\u5B83\u5C06\u81EA\u52A8\u6210\u4E3A\u7BA1\u7406\u5458\u3002",
    fields: `
        <div class="field">
          <input type="text" name="username" id="username" placeholder="\u7528\u6237\u540D"
            autocomplete="username" autofocus required>
        </div>
        <div class="field">
          <input type="password" name="password" id="password" placeholder="\u8BBE\u7F6E\u5BC6\u7801"
            autocomplete="new-password" required>
        </div>
        <div class="field">
          <input type="password" id="confirm" placeholder="\u786E\u8BA4\u5BC6\u7801"
            autocomplete="new-password" required>
        </div>
        <button type="submit" id="submit">\u521B\u5EFA\u8D26\u6237</button>`,
    script: `
    var form = document.getElementById('authForm');
    var username = document.getElementById('username');
    var pw = document.getElementById('password');
    var cf = document.getElementById('confirm');
    var error = document.getElementById('error');
    var submit = document.getElementById('submit');

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      error.textContent = window.dshLoginTranslate('');
      if (username.value.length < 1) {
        error.textContent = window.dshLoginTranslate('\u7528\u6237\u540D\u4E0D\u80FD\u4E3A\u7A7A');
        return;
      }
      if (pw.value.length < 1) {
        error.textContent = window.dshLoginTranslate('\u5BC6\u7801\u4E0D\u80FD\u4E3A\u7A7A');
        return;
      }
      if (pw.value !== cf.value) {
        error.textContent = window.dshLoginTranslate('\u4E24\u6B21\u8F93\u5165\u7684\u5BC6\u7801\u4E0D\u4E00\u81F4');
        cf.value = '';
        cf.focus();
        return;
      }
      submit.disabled = true;
      submit.textContent = window.dshLoginTranslate('\u521B\u5EFA\u4E2D\u2026');
      try {
        var res = await fetch('/api/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username.value, password: pw.value }),
        });
        if (res.ok) {
          window.location = '/';
        } else if (res.status === 403) {
          error.textContent = window.dshLoginTranslate('\u521D\u59CB\u5316\u5DF2\u5B8C\u6210\uFF0C\u8BF7\u76F4\u63A5\u767B\u5F55');
        } else if (res.status === 400) {
          error.textContent = window.dshLoginTranslate('\u8BF7\u6C42\u65E0\u6548\uFF08\u7528\u6237\u540D\u9650\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\u548C\u8FDE\u5B57\u7B26\uFF0C\u6700\u957F 32 \u4F4D\uFF0C\u6216\u6709\u6548\u90AE\u7BB1\u5730\u5740\uFF09');
        } else {
          error.textContent = window.dshLoginTranslate('\u672A\u77E5\u9519\u8BEF');
        }
      } catch (err) {
        error.textContent = window.dshLoginTranslate('\u7F51\u7EDC\u9519\u8BEF\uFF0C\u8BF7\u91CD\u8BD5');
      } finally {
        submit.disabled = false;
        submit.textContent = window.dshLoginTranslate('\u521B\u5EFA\u8D26\u6237');
      }
    });`
  }, locale);
}

// src/seam/web-runtime.ts
import { existsSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { createRequire } from "node:module";
import { dirname as dirname6, join as join4 } from "node:path";
var ALL_INTERFACES_HOST = "0.0.0.0";
function resolveLanTrust(bindHost, extra2) {
  const lanAddresses = bindHost === ALL_INTERFACES_HOST ? Object.values(networkInterfaces()).flat().filter((iface) => iface !== void 0 && iface.family === "IPv4" && !iface.internal).map((iface) => iface.address) : [];
  return { lanAddresses, trustedHosts: [...lanAddresses, ...extra2] };
}
function resolveDistIndex() {
  const require2 = createRequire(import.meta.url);
  const errors = [];
  try {
    const pkgJson = require2.resolve("@deepseek-ai/dsh-web-frontend/package.json");
    const candidate = join4(dirname6(pkgJson), "dist", "index.html");
    if (existsSync(candidate)) return candidate;
  } catch (error) {
    errors.push(error);
  }
  try {
    return require2.resolve("@deepseek-ai/dsh-web-frontend/dist/index.html");
  } catch (error) {
    errors.push(error);
  }
  throw new Error(`dsh-login: frontend dist not found; run pnpm run build from the deepseek-harness repository root first, or set config.distIndex explicitly (${String(errors[0])})`);
}
var DSH_WEB_URL = "DSH_WEB_URL";
var LOOPBACK_HOST = "127.0.0.1";
function urlHost(bindHost) {
  return bindHost === ALL_INTERFACES_HOST ? LOOPBACK_HOST : bindHost;
}
function printWebUrl(ctx, runtime) {
  const print = () => {
    try {
      const webServer = ctx.get("webServer");
      if (webServer === void 0) return;
      const host = urlHost(webServer.host);
      const lanCandidate = runtime.lanAddresses[0];
      const suffix = lanCandidate === void 0 ? "" : ` (LAN: http://${lanCandidate}:${String(webServer.port)})`;
      console.log(`dsh web: http://${host}:${String(webServer.port)}${suffix}`);
    } catch {
    }
  };
  try {
    const settled = ctx.get("loader")?.await();
    if (settled === void 0) print();
    else void settled.then(() => print(), () => {
    });
  } catch {
  }
}
function advertisedUrl(ctx) {
  const webServer = ctx.get("webServer");
  if (webServer === void 0) return "";
  const origin = webServer;
  if (typeof origin.getOrigin === "function") {
    try {
      return origin.getOrigin();
    } catch {
    }
  }
  return `http://${urlHost(webServer.host)}:${String(webServer.port)}`;
}
function hasService(ctx, name2) {
  try {
    return ctx.get(name2) !== void 0;
  } catch {
    return false;
  }
}
function warnSoft(ctx, message) {
  try {
    const logger = ctx.logger;
    if (typeof logger?.warn === "function") logger.warn(message);
  } catch {
  }
}
function nativeWebRuntimeConfigured(ctx) {
  try {
    const loader = ctx.get("loader");
    if (loader === void 0 || typeof loader.entries !== "function") return false;
    for (const entry of loader.entries()) {
      const options = entry?.options;
      if (options === void 0) continue;
      if (options.id === "web-runtime") return true;
      if (typeof options.name === "string" && options.name.includes("dsh-web-app")) return true;
    }
    return false;
  } catch {
    return true;
  }
}
function ensureWebApp(ctx, _trustedHosts = []) {
  try {
    if (hasService(ctx, "webApp")) return;
    ctx.provide("webApp", { getAdvertisedUrl: () => advertisedUrl(ctx) });
  } catch (error) {
    warnSoft(ctx, `dsh-login: could not provide fallback webApp: ${String(error)}`);
  }
}
function provideWebRuntime(ctx, trustedHosts) {
  const bindHost = ctx.get("webServer")?.host ?? ALL_INTERFACES_HOST;
  const runtime = resolveLanTrust(bindHost, trustedHosts);
  try {
    if (!hasService(ctx, "webRuntime")) ctx.provide("webRuntime", runtime);
  } catch (error) {
    warnSoft(ctx, `dsh-login: could not provide webRuntime: ${String(error)}`);
  }
  ensureWebApp(ctx, trustedHosts);
  printWebUrl(ctx, runtime);
  try {
    const shellEnv = ctx.get("shellEnv");
    if (shellEnv !== void 0) {
      ctx.effect(() => shellEnv.register({
        name: "web-runtime",
        variables: {
          [DSH_WEB_URL]: { description: "Canonical local URL of the DeepSeek Harness Web GUI serving this session." }
        },
        resolve: () => {
          const webServer = ctx.get("webServer");
          if (webServer === void 0) return { [DSH_WEB_URL]: "" };
          return { [DSH_WEB_URL]: `http://${urlHost(webServer.host)}:${String(webServer.port)}` };
        }
      }), "dsh-login: DSH_WEB_URL shell variable");
    }
  } catch (error) {
    warnSoft(ctx, `dsh-login: could not register DSH_WEB_URL shell variable: ${String(error)}`);
  }
  return runtime;
}

// src/seam/glue.ts
var DSH_LOGIN_OWNERSHIP_SERVICE = "dshLoginOwnership";
function createDshLoginIsolation(deps) {
  return createRemoteIsolation({
    ownership: deps.ownership,
    currentSessionId: deps.currentSessionId ?? (() => void 0),
    isAdmin: deps.isAdmin
  });
}
function composeGuardedGateway(gateway, isolation) {
  return wrapRemoteGateway(gateway, isolation.resolveUser, isolation.owns);
}
function getDshLoginOwnership(ctx) {
  try {
    const get = ctx.get;
    return get.call(ctx, DSH_LOGIN_OWNERSHIP_SERVICE);
  } catch {
    return void 0;
  }
}
function composeDshLoginGuard(ctx, gateway) {
  const ownership = getDshLoginOwnership(ctx);
  if (ownership === void 0) return gateway;
  const agents = ctx.agents;
  const isolation = createDshLoginIsolation({
    ownership,
    currentSessionId: () => agents?.currentInitiator?.()?.id
  });
  return composeGuardedGateway(gateway, isolation);
}

// src/index.ts
var name = "dsh-login";
var inject = ["webServer", "credentials"];
function renderStorageUnavailablePage(locale) {
  const zh = locale === "zh";
  const title = zh ? "\u7528\u6237\u5B58\u50A8\u6682\u4E0D\u53EF\u7528" : locale === "ru" ? "\u0425\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0435\u0439 \u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E" : "User storage temporarily unavailable";
  const detail = zh ? "\u65E0\u6CD5\u8BFB\u53D6\u8D26\u6237\u6570\u636E\u3002\u4E3A\u4FDD\u62A4\u5DF2\u6709\u8D26\u6237\uFF0C\u767B\u5F55\u4E0E\u521D\u59CB\u5316\u5DF2\u4E34\u65F6\u5173\u95ED\uFF0C\u8BF7\u7A0D\u540E\u5237\u65B0\u91CD\u8BD5\u3002" : locale === "ru" ? "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0443\u0447\u0451\u0442\u043D\u044B\u0445 \u0437\u0430\u043F\u0438\u0441\u0435\u0439. \u0412\u0445\u043E\u0434 \u0438 \u0438\u043D\u0438\u0446\u0438\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u044F \u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E \u043E\u0442\u043A\u043B\u044E\u0447\u0435\u043D\u044B. \u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u043F\u043E\u043F\u044B\u0442\u043A\u0443 \u043F\u043E\u0437\u0436\u0435." : "Account data could not be read. Sign-in and setup are temporarily disabled to protect existing accounts. Please retry shortly.";
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head><body><main><h1>${title}</h1><p>${detail}</p></main></body></html>`;
}
function apply(ctx, config) {
  if (!config.enabled) return;
  const logWarn = (message) => {
    try {
      const logger = ctx.logger;
      if (typeof logger?.warn === "function") logger.warn(message);
      else console.warn(message);
    } catch {
    }
  };
  const dataDir = config.dataDir === "" ? join5(resolveDshHome(), ".dsh-login") : config.dataDir;
  const store = new SessionStore(config.sessionTtl, join5(dataDir, "sessions.json"));
  const users = new UserStore(ctx.credentials, usersCredentialRef(config.password));
  const ownership = new OwnershipIndex(join5(dataDir, "ownership.json"));
  const hosts = new TrustedHosts(join5(dataDir, "trusted-hosts.json"));
  const defaultWorkspaceSetting = new DefaultWorkspaceSetting(join5(dataDir, "settings.json"), config.defaultWorkspace);
  const remoteWebUiSetting = new BooleanSetting(join5(dataDir, "settings-remote-web-ui.json"), config.remoteWebUiCompat);
  const sidebarSetting = new BooleanSetting(join5(dataDir, "settings-sidebar.json"), true);
  const remoteWebUiCompat = new RemoteWebUiCompat({
    getSettings: () => ctx.get("settings")
  });
  let distIndex = config.distIndex;
  if (distIndex === "") {
    try {
      distIndex = resolveDistIndex();
    } catch (error) {
      logWarn(`dsh-login: frontend dist auto-resolution failed, relying on native resource pipeline: ${String(error)}`);
      distIndex = "";
    }
  }
  const gatewayConfig = { ...config, distIndex };
  const loginDeps = { users, store, sessionTtl: config.sessionTtl, hosts, autoTrust: config.autoTrustHosts };
  if (config.takeOverWebRuntime) {
    try {
      provideWebRuntime(ctx, config.trustedHosts);
    } catch (error) {
      logWarn(`dsh-login: legacy webRuntime provisioning failed: ${String(error)}`);
    }
  }
  const workspaceRoot = config.workspaceRoot === "" ? join5(resolveDshHome(), "workspaces") : config.workspaceRoot;
  const provisioner = new DefaultWorkspaceProvisioner({
    workspaceRoot,
    getApi: createHostSessionApi(ctx),
    ownership,
    getRegistry: () => tryGetService(ctx, "workspaceRegistry"),
    enabled: () => defaultWorkspaceSetting.get()
  });
  try {
    if (ctx.get("dshLoginOwnership") === void 0) ctx.provide("dshLoginOwnership", ownership);
  } catch (error) {
    logWarn(`dsh-login: could not publish dshLoginOwnership service: ${String(error)}`);
  }
  const loginPageRoute = {
    kind: "exact",
    path: "/login",
    auth: "anonymous",
    handler: async (req, res) => {
      const locale = negotiateLoginLocale(req.headers["accept-language"]);
      let isEmpty;
      try {
        isEmpty = await users.isEmpty();
      } catch (error) {
        logWarn(`dsh-login: /login could not read user store: ${String(error)}`);
        res.writeHead(503, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        res.end(renderStorageUnavailablePage(locale));
        return;
      }
      const html = isEmpty ? renderSetupPage(locale) : renderLoginPage(locale);
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(html);
    }
  };
  const identity = createWebIdentity(ctx, store);
  const gatewayHandler = createGatewayHandler(ctx, gatewayConfig, store, identity);
  const safeRegister = (label, route) => {
    try {
      ctx.effect(() => {
        try {
          return ctx.webServer.register({ ...route, auth: "anonymous" });
        } catch (error) {
          logWarn(`dsh-login: could not register ${label} (native routes unaffected): ${String(error)}`);
          return () => {
          };
        }
      }, label);
    } catch (error) {
      logWarn(`dsh-login: failed to schedule route ${label}: ${String(error)}`);
    }
  };
  safeRegister("dsh-login: /login", loginPageRoute);
  safeRegister("dsh-login: /api/auth/setup", {
    kind: "exact",
    path: "/api/auth/setup",
    auth: "anonymous",
    handler: createSetupHandler(loginDeps)
  });
  safeRegister("dsh-login: /api/auth/login", {
    kind: "exact",
    path: "/api/auth/login",
    auth: "anonymous",
    handler: createLoginHandler(loginDeps)
  });
  safeRegister("dsh-login: /api/auth/logout", {
    kind: "exact",
    path: "/api/auth/logout",
    auth: "anonymous",
    handler: createLogoutHandler(store)
  });
  safeRegister("dsh-login: /logout", {
    kind: "exact",
    path: "/logout",
    auth: "anonymous",
    handler: createLogoutRedirectHandler(store)
  });
  for (const route of createAdminRoutes({
    users,
    store,
    hosts,
    defaultWorkspaceSetting,
    remoteWebUiSetting,
    sidebarSetting,
    remoteWebUiCompat,
    onRemoteWebUiApply: (enabled) => applyWithRetry(remoteWebUiCompat, enabled, config.remoteWebUiPublicBaseUrl, 3, 50).catch(() => "unregistered")
  })) {
    safeRegister(`dsh-login: ${route.path}`, { ...route, auth: "anonymous" });
  }
  try {
    void applyWithRetry(remoteWebUiCompat, remoteWebUiSetting.get(), config.remoteWebUiPublicBaseUrl).catch((error) => logWarn(`dsh-login: remote-web-ui compat background apply failed: ${String(error)}`));
  } catch (error) {
    logWarn(`dsh-login: remote-web-ui compat init failed: ${String(error)}`);
  }
  try {
    ctx.effect(
      () => ctx.on("webserver/request", createPageGateListener({
        store,
        identity,
        config: { distIndex: gatewayConfig.distIndex, uiRoleGate: gatewayConfig.uiRoleGate },
        gatewayHandler,
        webServer: ctx.webServer,
        logger: { warn: logWarn }
      }), { prepend: true }),
      "dsh-login: page gate"
    );
  } catch (error) {
    logWarn(`dsh-login: could not attach page gate: ${String(error)}`);
  }
  try {
    if (!nativeWebRuntimeConfigured(ctx)) ensureWebApp(ctx, config.trustedHosts);
  } catch {
  }
  try {
    ctx.inject(["connection", "connection:authentication"], (fork) => {
      fork.effect(
        () => {
          try {
            return identity.register(fork.connection);
          } catch (error) {
            logWarn(`dsh-login: connection authentication provider failed: ${String(error)}`);
            return () => {
            };
          }
        },
        "dsh-login: connection authentication provider"
      );
    });
  } catch (error) {
    logWarn(`dsh-login: connection provider injection failed: ${String(error)}`);
  }
  if (config.apiBridgeAuth) {
    const reported = /* @__PURE__ */ new Set();
    const reportUnknownMethod = (method, username) => {
      if (reported.has(method)) return;
      reported.add(method);
      logWarn(`dsh-login: /api/${method} was denied for '${username}' but is not part of the DSH ${WIRE_SURFACE_DSH_VERSION} wire surface this build knows \u2014 upstream may have renamed it; refresh src/lib/api-filter.ts (node scripts/dump-wire-surface.mjs)`);
    };
    const ownedProvider = (username) => probeOwnedSessionIds(username, ownership, createHostSessionSource(ctx));
    ctx.effect(
      () => ctx.on("connection/request", createApiBridgeAuth({
        store,
        ownership,
        quietDenials: config.quietDenials,
        ownedProvider,
        provisioner,
        onUnknownMethod: reportUnknownMethod
      }), { global: true }),
      "dsh-login: /api bridge auth wall"
    );
  }
  if (config.apiBridgeAuth) {
    const guardDeps = {
      store,
      ownership,
      sessionSource: () => createHostSessionSource(ctx)
    };
    ctx.inject(["connection", "typertGateway"], (fork) => {
      fork.effect(() => {
        let uninstallAdmit = () => {
        };
        let uninstallDispatch = () => {
        };
        try {
          uninstallAdmit = installAdmitShadow(fork.connection, guardDeps, logWarn);
        } catch (error) {
          logWarn(`dsh-login: admit shadow skipped: ${String(error)}`);
        }
        try {
          uninstallDispatch = installDispatchShadows(tryGetService(fork, "typertGateway"), guardDeps, logWarn);
        } catch (error) {
          logWarn(`dsh-login: dispatch shadow skipped: ${String(error)}`);
        }
        return () => {
          try {
            uninstallAdmit();
          } catch {
          }
          try {
            uninstallDispatch();
          } catch {
          }
        };
      }, "dsh-login: dispatch-seam guard");
    });
  }
  const cap = deriveCapabilities({ username: "", isAdmin: false });
  const sessionBaselineScript = `window.__DSH_SESSION__={username:null,isAdmin:false,capabilities:${JSON.stringify(cap)}};`;
  ctx.effect(() => ctx.on("webserver/index-inject", (table) => {
    table.push({ kind: "script", placement: "head", text: sessionBaselineScript });
  }), "dsh-login: capability baseline injection");
  ctx.effect(() => () => {
    try {
      identity.disposeAll();
    } catch {
    }
    return Promise.all([store.flush(), ownership.flush(), hosts.flush(), defaultWorkspaceSetting.flush(), remoteWebUiSetting.flush(), sidebarSetting.flush()]);
  }, "dsh-login: sessions + ownership + hosts + settings flush");
}
export {
  Config,
  DSH_LOGIN_OWNERSHIP_SERVICE,
  apply,
  composeDshLoginGuard,
  composeGuardedGateway,
  createDshLoginIsolation,
  createRemoteIsolation,
  getDshLoginOwnership,
  inject,
  name,
  wrapRemoteGateway
};
//# sourceMappingURL=index.js.map
