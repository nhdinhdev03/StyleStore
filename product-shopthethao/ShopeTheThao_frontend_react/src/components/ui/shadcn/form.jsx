import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { HelpCircle } from "lucide-react";
import { cn } from "utils/cn";
import { Tooltip } from "./overlay";

/* ==========================================================================
   Path utilities for nested field names (string or ['list', 0, 'field'])
   ========================================================================== */
function toPath(name) {
  if (name === undefined || name === null) return [];
  return Array.isArray(name) ? name : [name];
}

function pathKey(name) {
  return toPath(name).join(".");
}

function getIn(obj, path) {
  return toPath(path).reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

function setIn(obj, path, value) {
  const keys = toPath(path);
  if (keys.length === 0) return obj;
  const clone = Array.isArray(obj) ? [...obj] : { ...(obj || {}) };
  let cur = clone;
  for (let i = 0; i < keys.length - 1; i += 1) {
    const k = keys[i];
    const nextKey = keys[i + 1];
    const existing = cur[k];
    if (existing !== null && typeof existing === "object") {
      cur[k] = Array.isArray(existing) ? [...existing] : { ...existing };
    } else {
      cur[k] = typeof nextKey === "number" ? [] : {};
    }
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = value;
  return clone;
}

function deepMerge(target, source) {
  if (!source || typeof source !== "object" || Array.isArray(source)) return source;
  const out = { ...(target || {}) };
  Object.keys(source).forEach((k) => {
    const sv = source[k];
    const tv = out[k];
    const isPlain =
      sv &&
      typeof sv === "object" &&
      !Array.isArray(sv) &&
      typeof sv.format !== "function" &&
      !(sv instanceof Date) &&
      !(sv instanceof Blob) &&
      !(sv instanceof RegExp);
    if (isPlain) {
      out[k] = deepMerge(tv && typeof tv === "object" && !Array.isArray(tv) ? tv : {}, sv);
    } else {
      out[k] = sv;
    }
  });
  return out;
}

/* ==========================================================================
   Form Store (compatible with AntD Form.useForm API)
   ========================================================================== */
async function runRules(rules, value, form) {
  if (!Array.isArray(rules) || rules.length === 0) return null;
  for (const rawRule of rules) {
    const rule = typeof rawRule === "function" ? rawRule(form) : rawRule;
    if (!rule) continue;
    const isEmpty =
      value === undefined ||
      value === null ||
      value === "" ||
      (Array.isArray(value) && value.length === 0);

    if (rule.required && isEmpty) {
      return rule.message || "Vui lòng nhập thông tin này";
    }
    if (rule.whitespace && typeof value === "string" && value.length > 0 && value.trim() === "") {
      return rule.message || "Không được chỉ chứa khoảng trắng";
    }
    if (!isEmpty) {
      if (rule.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) {
        return rule.message || "Email không hợp lệ";
      }
      if (rule.type === "url") {
        try {
          new URL(String(value));
        } catch {
          return rule.message || "URL không hợp lệ";
        }
      }
      if (rule.type === "number" && (typeof value !== "number" || Number.isNaN(value))) {
        return rule.message || "Phải là số hợp lệ";
      }
      if (rule.pattern && !rule.pattern.test(String(value))) {
        return rule.message || "Định dạng không hợp lệ";
      }
      if (rule.min !== undefined) {
        if (typeof value === "number" && value < rule.min) {
          return rule.message || `Giá trị tối thiểu là ${rule.min}`;
        }
        if ((typeof value === "string" || Array.isArray(value)) && value.length < rule.min) {
          return rule.message || `Tối thiểu ${rule.min} ký tự`;
        }
      }
      if (rule.max !== undefined) {
        if (typeof value === "number" && value > rule.max) {
          return rule.message || `Giá trị tối đa là ${rule.max}`;
        }
        if ((typeof value === "string" || Array.isArray(value)) && value.length > rule.max) {
          return rule.message || `Tối đa ${rule.max} ký tự`;
        }
      }
      if (rule.len !== undefined && typeof value === "string" && value.length !== rule.len) {
        return rule.message || `Độ dài phải là ${rule.len} ký tự`;
      }
    }
    if (typeof rule.validator === "function") {
      try {
        await rule.validator(rule, value);
      } catch (err) {
        return err?.message || String(err || "Giá trị không hợp lệ");
      }
    }
  }
  return null;
}

class FormStore {
  constructor() {
    this.values = {};
    this.initialValues = {};
    this.errors = {};
    this.listeners = new Set();
    this.fieldsMeta = new Map(); // pathKey -> { name, rules }
    this.onValuesChange = null;
    this.touched = false;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    this.listeners.forEach((fn) => fn());
  }

  registerField(name, rules) {
    const key = pathKey(name);
    if (!key) return () => {};
    this.fieldsMeta.set(key, { name: toPath(name), rules: rules || [] });
    return () => {
      this.fieldsMeta.delete(key);
    };
  }

  setInitialValues(init) {
    this.initialValues = init ? deepMerge({}, init) : {};
    if (Object.keys(this.values).length === 0 && init) {
      this.values = deepMerge({}, init);
    }
  }

  getFieldValue(name) {
    return getIn(this.values, name);
  }

  getFieldsValue(all = false) {
    if (all === true) return { ...this.values };
    if (Array.isArray(all)) {
      const out = {};
      all.forEach((n) => {
        out[pathKey(n)] = getIn(this.values, n);
      });
      return out;
    }
    return { ...this.values };
  }

  setFieldValue(name, value, emit = true) {
    const next = setIn(this.values, name, value);
    this.values = next;
    this.touched = true;
    const key = pathKey(name);
    if (this.errors[key]) {
      const nextErr = { ...this.errors };
      delete nextErr[key];
      this.errors = nextErr;
    }
    if (emit && this.onValuesChange) {
      const changed = setIn({}, name, value);
      this.onValuesChange(changed, this.getFieldsValue(true));
    }
    this.notify();
  }

  setFieldsValue(partial) {
    if (!partial || typeof partial !== "object") return;
    this.values = deepMerge(this.values, partial);
    // Clear errors for touched top-level keys
    const nextErr = { ...this.errors };
    Object.keys(partial).forEach((k) => {
      Object.keys(nextErr).forEach((ek) => {
        if (ek === k || ek.startsWith(`${k}.`)) delete nextErr[ek];
      });
    });
    this.errors = nextErr;
    this.notify();
  }

  setFields(list = []) {
    const nextErr = { ...this.errors };
    list.forEach((entry) => {
      const k = pathKey(entry.name);
      if ("value" in entry) {
        this.values = setIn(this.values, entry.name, entry.value);
      }
      if (Array.isArray(entry.errors)) {
        if (entry.errors.length > 0) nextErr[k] = entry.errors[0];
        else delete nextErr[k];
      }
    });
    this.errors = nextErr;
    this.notify();
  }

  resetFields(names) {
    if (Array.isArray(names) && names.length > 0) {
      const nextErr = { ...this.errors };
      names.forEach((n) => {
        const initVal = getIn(this.initialValues, n);
        this.values = setIn(this.values, n, initVal);
        delete nextErr[pathKey(n)];
      });
      this.errors = nextErr;
    } else {
      this.values = deepMerge({}, this.initialValues);
      this.errors = {};
      this.touched = false;
    }
    this.notify();
  }

  isFieldsTouched() {
    return this.touched;
  }

  getFieldError(name) {
    const err = this.errors[pathKey(name)];
    return err ? [err] : [];
  }

  async validateField(name) {
    const key = pathKey(name);
    const meta = this.fieldsMeta.get(key);
    if (!meta || !meta.rules?.length) return null;
    const val = this.getFieldValue(meta.name);
    const msg = await runRules(meta.rules, val, this.api);
    const nextErr = { ...this.errors };
    if (msg) nextErr[key] = msg;
    else delete nextErr[key];
    this.errors = nextErr;
    this.notify();
    return msg;
  }

  async validateFields(nameList) {
    const entries = Array.isArray(nameList)
      ? nameList.map((n) => [pathKey(n), this.fieldsMeta.get(pathKey(n)) || { name: toPath(n), rules: [] }])
      : Array.from(this.fieldsMeta.entries());

    const errorFields = [];
    const nextErrors = { ...this.errors };

    for (const [k, meta] of entries) {
      const val = this.getFieldValue(meta.name);
      const errMsg = await runRules(meta.rules, val, this.api);
      if (errMsg) {
        nextErrors[k] = errMsg;
        errorFields.push({ name: meta.name, errors: [errMsg] });
      } else {
        delete nextErrors[k];
      }
    }

    this.errors = nextErrors;
    this.notify();

    if (errorFields.length > 0) {
      const err = new Error(errorFields[0].errors[0] || "Validation failed");
      err.errorFields = errorFields;
      err.values = this.getFieldsValue(true);
      throw err;
    }

    return this.getFieldsValue(true);
  }

  getAPI() {
    if (!this.api) {
      this.api = {
        __store: this,
        getFieldValue: (n) => this.getFieldValue(n),
        getFieldsValue: (a) => this.getFieldsValue(a),
        setFieldValue: (n, v) => this.setFieldValue(n, v, false),
        setFieldsValue: (p) => this.setFieldsValue(p),
        setFields: (l) => this.setFields(l),
        resetFields: (n) => this.resetFields(n),
        validateFields: (n) => this.validateFields(n),
        isFieldsTouched: () => this.isFieldsTouched(),
        getFieldError: (n) => this.getFieldError(n),
        scrollToField: () => {},
        submit: () => {},
      };
    }
    return this.api;
  }
}

const FormContext = createContext(null);
const FieldPrefixContext = createContext([]);

export function useForm(externalForm) {
  const ref = useRef(null);
  if (externalForm) return [externalForm];
  if (!ref.current) {
    ref.current = new FormStore().getAPI();
  }
  return [ref.current];
}

export function useWatch(name, formInstance) {
  const ctx = useContext(FormContext);
  const store = formInstance?.__store || ctx?.store;
  const prefix = useContext(FieldPrefixContext);
  const fullPath = Array.isArray(name) ? name : prefix.length ? [...prefix, name] : name;
  const [, force] = useState(0);

  useEffect(() => {
    if (!store) return undefined;
    return store.subscribe(() => force((c) => c + 1));
  }, [store]);

  if (!store) return undefined;
  return name === undefined ? store.getFieldsValue(true) : store.getFieldValue(fullPath);
}

export const Form = ({
  form: externalForm,
  layout = "vertical",
  initialValues,
  onFinish,
  onFinishFailed,
  onValuesChange,
  className,
  style,
  children,
  id,
  requiredMark = true,
  ...props
}) => {
  const [internalForm] = useForm(externalForm);
  const store = internalForm.__store;
  const initAppliedRef = useRef(false);

  if (!initAppliedRef.current) {
    initAppliedRef.current = true;
    store.setInitialValues(initialValues);
  }

  store.onValuesChange = onValuesChange || null;

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    try {
      const values = await store.validateFields();
      onFinish?.(values);
    } catch (err) {
      onFinishFailed?.(err);
    }
  };

  store.getAPI().submit = handleSubmit;

  return (
    <FormContext.Provider value={{ store, layout, requiredMark }}>
      <form
        id={id}
        noValidate
        onSubmit={handleSubmit}
        style={style}
        className={cn(
          layout === "inline" ? "flex flex-wrap items-end gap-3" : "flex flex-col",
          className
        )}
        {...props}
      >
        {children}
      </form>
    </FormContext.Provider>
  );
};

Form.useForm = useForm;
Form.useWatch = useWatch;

Form.Item = ({
  name,
  label,
  rules,
  valuePropName = "value",
  getValueFromEvent,
  normalize,
  initialValue,
  extra,
  help,
  tooltip,
  noStyle = false,
  hidden = false,
  required,
  className,
  style,
  labelCol,
  wrapperCol,
  children,
}) => {
  const ctx = useContext(FormContext);
  const prefix = useContext(FieldPrefixContext);
  const store = ctx?.store;
  const [, force] = useState(0);

  const hasName = name !== undefined && name !== null;
  const fullPath = hasName
    ? prefix.length > 0
      ? [...prefix, ...toPath(name)]
      : toPath(name)
    : [];
  const key = pathKey(fullPath);

  // Apply initialValue once if missing (silent write to avoid cross-component setState during render)
  const initDoneRef = useRef(false);
  if (store && hasName && !initDoneRef.current && initialValue !== undefined) {
    initDoneRef.current = true;
    if (store.getFieldValue(fullPath) === undefined) {
      store.values = setIn(store.values, fullPath, initialValue);
    }
  }

  useEffect(() => {
    if (!store || !hasName) return undefined;
    const unreg = store.registerField(fullPath, rules);
    const unsub = store.subscribe(() => force((c) => c + 1));
    return () => {
      unreg();
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, key, JSON.stringify(rules?.map((r) => (typeof r === "object" ? { required: r.required, min: r.min, max: r.max, type: r.type, message: r.message } : "fn")))]);

  // Also keep latest validator closures in fieldsMeta
  useEffect(() => {
    if (store && hasName) {
      store.fieldsMeta.set(key, { name: fullPath, rules: rules || [] });
    }
  });

  if (hidden) return null;

  const isRequired =
    required !== undefined
      ? required
      : Array.isArray(rules) &&
        rules.some((r) => (typeof r === "object" ? r?.required : false));

  const fieldValue = store && hasName ? store.getFieldValue(fullPath) : undefined;
  const errorMsg = store && hasName ? store.errors[key] : undefined;

  const renderControl = () => {
    if (typeof children === "function") {
      return children(store?.getAPI());
    }
    if (!hasName || !store || !React.isValidElement(children)) {
      return children;
    }

    const childOnChange = children.props.onChange;
    const injectedProps = {
      id: children.props.id || (key ? `field-${key}` : undefined),
      [valuePropName]:
        valuePropName === "checked"
          ? Boolean(fieldValue)
          : fieldValue !== undefined
          ? fieldValue
          : valuePropName === "fileList"
          ? []
          : undefined,
      status: errorMsg ? "error" : children.props.status,
      "aria-invalid": errorMsg ? true : undefined,
      onChange: (...args) => {
        let nextVal;
        if (typeof getValueFromEvent === "function") {
          nextVal = getValueFromEvent(...args);
        } else {
          const ev = args[0];
          if (valuePropName === "checked") {
            nextVal =
              ev && typeof ev === "object" && "target" in ev
                ? ev.target.checked
                : Boolean(ev);
          } else if (ev && typeof ev === "object" && "target" in ev && "value" in ev.target) {
            nextVal = ev.target.value;
          } else {
            nextVal = ev;
          }
        }
        if (typeof normalize === "function") {
          nextVal = normalize(nextVal, fieldValue, store.getFieldsValue(true));
        }
        store.setFieldValue(fullPath, nextVal, true);
        childOnChange?.(...args);
      },
    };

    return React.cloneElement(children, injectedProps);
  };

  if (noStyle) {
    return renderControl();
  }

  void labelCol;
  void wrapperCol;

  const isHorizontal = ctx?.layout === "horizontal";

  return (
    <div
      style={style}
      className={cn(
        "min-w-0",
        ctx?.layout === "inline" ? "mb-0" : "mb-4",
        isHorizontal && "grid grid-cols-1 sm:grid-cols-[140px_1fr] sm:items-start sm:gap-3",
        className
      )}
    >
      {label !== undefined && label !== null && (
        <div className={cn("flex items-center gap-1.5 mb-1.5", isHorizontal && "sm:pt-2 sm:mb-0")}>
          <LabelPrimitive.Root
            htmlFor={key ? `field-${key}` : undefined}
            className="text-[12.5px] font-medium text-[#09090b] leading-snug inline-flex items-center gap-1"
          >
            {isRequired && ctx?.requiredMark !== false && (
              <span className="text-[#dc2626] font-bold" aria-hidden="true">
                *
              </span>
            )}
            <span>{label}</span>
          </LabelPrimitive.Root>
          {tooltip && (
            <Tooltip title={typeof tooltip === "object" ? tooltip.title : tooltip}>
              <span className="inline-flex text-[#a1a1aa] hover:text-[#52525b] cursor-help">
                <HelpCircle className="w-3.5 h-3.5" />
              </span>
            </Tooltip>
          )}
        </div>
      )}

      <div className="min-w-0 flex-1">
        {renderControl()}
        {errorMsg ? (
          <p role="alert" className="text-[11.5px] font-medium text-[#dc2626] mt-1 m-0 leading-snug">
            {errorMsg}
          </p>
        ) : help ? (
          <p className="text-[11.5px] text-[#71717a] mt-1 m-0 leading-snug">{help}</p>
        ) : null}
        {extra && (
          <div className="text-[11.5px] text-[#71717a] mt-1 leading-snug">{extra}</div>
        )}
      </div>
    </div>
  );
};

Form.List = ({ name, initialValue, children }) => {
  const ctx = useContext(FormContext);
  const parentPrefix = useContext(FieldPrefixContext);
  const store = ctx?.store;
  const [, force] = useState(0);
  const listPath = parentPrefix.length > 0 ? [...parentPrefix, ...toPath(name)] : toPath(name);

  useEffect(() => {
    if (!store) return undefined;
    if (store.getFieldValue(listPath) === undefined && initialValue !== undefined) {
      store.setFieldValue(listPath, initialValue, false);
    }
    return store.subscribe(() => force((c) => c + 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, pathKey(listPath)]);

  const rawList = store ? store.getFieldValue(listPath) : [];
  const items = Array.isArray(rawList) ? rawList : [];

  const fields = items.map((_, idx) => ({
    key: idx,
    name: idx,
    fieldKey: idx,
  }));

  const ops = {
    add: (defaultValue = {}, insertIndex) => {
      if (!store) return;
      const cur = Array.isArray(store.getFieldValue(listPath))
        ? [...store.getFieldValue(listPath)]
        : [];
      if (insertIndex !== undefined && insertIndex >= 0 && insertIndex <= cur.length) {
        cur.splice(insertIndex, 0, defaultValue);
      } else {
        cur.push(defaultValue);
      }
      store.setFieldValue(listPath, cur, true);
    },
    remove: (index) => {
      if (!store) return;
      const cur = Array.isArray(store.getFieldValue(listPath))
        ? [...store.getFieldValue(listPath)]
        : [];
      const indices = Array.isArray(index) ? index : [index];
      const next = cur.filter((_, i) => !indices.includes(i));
      store.setFieldValue(listPath, next, true);
    },
    move: (from, to) => {
      if (!store) return;
      const cur = Array.isArray(store.getFieldValue(listPath))
        ? [...store.getFieldValue(listPath)]
        : [];
      if (from < 0 || from >= cur.length || to < 0 || to >= cur.length) return;
      const [moved] = cur.splice(from, 1);
      cur.splice(to, 0, moved);
      store.setFieldValue(listPath, cur, true);
    },
  };

  const listKey = pathKey(listPath);
  const listErrors =
    store && store.errors[listKey] ? [store.errors[listKey]] : [];

  return (
    <FieldPrefixContext.Provider value={listPath}>
      {typeof children === "function"
        ? children(fields, ops, { errors: listErrors })
        : children}
    </FieldPrefixContext.Provider>
  );
};

Form.ErrorList = ({ errors = [], className }) => {
  const valid = Array.isArray(errors) ? errors.filter(Boolean) : [];
  if (valid.length === 0) return null;
  return (
    <div role="alert" className={cn("flex flex-col gap-0.5 mt-1", className)}>
      {valid.map((err, idx) => (
        <p key={idx} className="text-[11.5px] font-medium text-[#dc2626] m-0 leading-snug">
          {err}
        </p>
      ))}
    </div>
  );
};

export default Form;
