/* @ts-self-types="./neuromorphic_adapter.d.ts" */

export class WasmAdapter {
    static __wrap(ptr) {
        const obj = Object.create(WasmAdapter.prototype);
        obj.__wbg_ptr = ptr;
        WasmAdapterFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmAdapterFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmadapter_free(ptr, 0);
    }
    dispose() {
        wasm.wasmadapter_dispose(this.__wbg_ptr);
    }
    /**
     * `config` is `[3]` for the legacy delta-only contract, `[4]` for the
     * default v1 encoder mode, or `[4, mode]` to select it explicitly
     * (`0 = delta`, `1 = temporal`, `2 = rate`). `[5]` and `[5, mode]` select
     * the same encoder modes behind `kinetic-signals` telemetry extraction.
     * `[6]` and `[6, mode]` are contract 5 with the topology sent once
     * through [`WasmAdapter::topology`] instead of in every snapshot. `[7]`
     * and `[7, mode]` are contract 6 on the larger 48-neuron audited topology
     * ([`TopologySpec::V7`]); `[8]` and `[8, mode]` on the 64-neuron one
     * ([`TopologySpec::V8`]).
     * @param {bigint} seed
     * @param {Uint8Array | number[]} config
     * @returns {WasmAdapter}
     */
    static init(seed, config) {
        const val2 = BigInt.asIntN(64, seed);
        const ptr0 = passArray8ToWasm0(config, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmadapter_init(val2, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmAdapter.__wrap(ret[0]);
    }
    /**
     * @param {bigint} sequence
     * @param {Float32Array | number[]} samples
     */
    input(sequence, samples) {
        const val2 = BigInt.asIntN(64, sequence);
        const ptr0 = passArrayF32ToWasm0(samples, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmadapter_input(this.__wbg_ptr, val2, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * @returns {WasmState}
     */
    state() {
        const ret = wasm.wasmadapter_state(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmState.__wrap(ret[0]);
    }
    /**
     * @returns {WasmState}
     */
    step() {
        const ret = wasm.wasmadapter_step(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmState.__wrap(ret[0]);
    }
    /**
     * The topology every snapshot belongs to; contracts 6 to 8 read it once.
     * @returns {WasmTopology}
     */
    topology() {
        const ret = wasm.wasmadapter_topology(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmTopology.__wrap(ret[0]);
    }
}
if (Symbol.dispose) WasmAdapter.prototype[Symbol.dispose] = WasmAdapter.prototype.free;

export class WasmState {
    static __wrap(ptr) {
        const obj = Object.create(WasmState.prototype);
        obj.__wbg_ptr = ptr;
        WasmStateFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmStateFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmstate_free(ptr, 0);
    }
    /**
     * @returns {bigint}
     */
    get completed_step() {
        const ret = wasm.wasmstate_completed_step(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
    /**
     * @returns {number}
     */
    get contract_version() {
        const ret = wasm.wasmstate_contract_version(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get encoded_spike_channels() {
        const ret = wasm.wasmstate_encoded_spike_channels(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    get encoded_spike_count() {
        const ret = wasm.wasmstate_encoded_spike_count(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {bigint}
     */
    get encoded_spike_total() {
        const ret = wasm.wasmstate_encoded_spike_total(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
    /**
     * @returns {Float32Array}
     */
    get encoder_features() {
        const ret = wasm.wasmstate_encoder_features(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get encoder_mode() {
        const ret = wasm.wasmstate_encoder_mode(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {string}
     */
    get encoder_name() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.wasmstate_encoder_name(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    get error_status() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.wasmstate_error_status(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {bigint}
     */
    get last_sequence() {
        const ret = wasm.wasmstate_last_sequence(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
    /**
     * @returns {Float32Array}
     */
    get membrane_potentials() {
        const ret = wasm.wasmstate_membrane_potentials(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {number}
     */
    get protocol_wire_version() {
        const ret = wasm.wasmstate_protocol_wire_version(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {bigint}
     */
    get seed() {
        const ret = wasm.wasmstate_seed(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
    /**
     * @returns {Uint32Array}
     */
    get spike_neurons() {
        const ret = wasm.wasmstate_spike_neurons(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint16Array}
     */
    get topology_delays() {
        const ret = wasm.wasmstate_topology_delays(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {string}
     */
    get topology_digest() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.wasmstate_topology_digest(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {Uint16Array}
     */
    get topology_edge_delays() {
        const ret = wasm.wasmstate_topology_edge_delays(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_edge_sources() {
        const ret = wasm.wasmstate_topology_edge_sources(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_edge_targets() {
        const ret = wasm.wasmstate_topology_edge_targets(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Float32Array}
     */
    get topology_edge_weights() {
        const ret = wasm.wasmstate_topology_edge_weights(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_node_ids() {
        const ret = wasm.wasmstate_topology_node_ids(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_outgoing_edge_offsets() {
        const ret = wasm.wasmstate_topology_outgoing_edge_offsets(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint8Array}
     */
    get topology_polarities() {
        const ret = wasm.wasmstate_topology_polarities(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_rows() {
        const ret = wasm.wasmstate_topology_rows(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_targets() {
        const ret = wasm.wasmstate_topology_targets(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_weight_bits() {
        const ret = wasm.wasmstate_topology_weight_bits(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Float32Array}
     */
    get topology_weights() {
        const ret = wasm.wasmstate_topology_weights(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) WasmState.prototype[Symbol.dispose] = WasmState.prototype.free;

/**
 * The topology a contract-6 or -7 session sends once (`WasmAdapter.topology()`).
 * Getters mirror the `topology_*` fields of [`WasmState`].
 */
export class WasmTopology {
    static __wrap(ptr) {
        const obj = Object.create(WasmTopology.prototype);
        obj.__wbg_ptr = ptr;
        WasmTopologyFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmTopologyFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmtopology_free(ptr, 0);
    }
    /**
     * @returns {Uint16Array}
     */
    get topology_delays() {
        const ret = wasm.wasmtopology_topology_delays(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {string}
     */
    get topology_digest() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.wasmtopology_topology_digest(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {Uint16Array}
     */
    get topology_edge_delays() {
        const ret = wasm.wasmtopology_topology_edge_delays(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_edge_sources() {
        const ret = wasm.wasmtopology_topology_edge_sources(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_edge_targets() {
        const ret = wasm.wasmtopology_topology_edge_targets(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Float32Array}
     */
    get topology_edge_weights() {
        const ret = wasm.wasmtopology_topology_edge_weights(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_node_ids() {
        const ret = wasm.wasmtopology_topology_node_ids(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_outgoing_edge_offsets() {
        const ret = wasm.wasmtopology_topology_outgoing_edge_offsets(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint8Array}
     */
    get topology_polarities() {
        const ret = wasm.wasmtopology_topology_polarities(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_rows() {
        const ret = wasm.wasmtopology_topology_rows(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_targets() {
        const ret = wasm.wasmtopology_topology_targets(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Uint32Array}
     */
    get topology_weight_bits() {
        const ret = wasm.wasmtopology_topology_weight_bits(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {Float32Array}
     */
    get topology_weights() {
        const ret = wasm.wasmtopology_topology_weights(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) WasmTopology.prototype[Symbol.dispose] = WasmTopology.prototype.free;
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg_new_from_slice_1ed4a41a79189233: function(arg0, arg1) {
            const ret = new Uint16Array(getArrayU16FromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_from_slice_3512352010266e02: function(arg0, arg1) {
            const ret = new Uint32Array(getArrayU32FromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_from_slice_355c10c5d8f2addb: function(arg0, arg1) {
            const ret = new Float32Array(getArrayF32FromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_from_slice_b8daf545a41c6aa0: function(arg0, arg1) {
            const ret = new Uint8Array(getArrayU8FromWasm0(arg0, arg1));
            return ret;
        },
        __wbindgen_generic_0000000000000001: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./neuromorphic_adapter_bg.js": import0,
    };
}

const WasmAdapterFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmadapter_free(ptr, 1));
const WasmStateFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmstate_free(ptr, 1));
const WasmTopologyFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmtopology_free(ptr, 1));

function getArrayF32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayU16FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint16ArrayMemory0().subarray(ptr / 2, ptr / 2 + len);
}

function getArrayU32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedFloat32ArrayMemory0 = null;
function getFloat32ArrayMemory0() {
    if (cachedFloat32ArrayMemory0 === null || cachedFloat32ArrayMemory0.byteLength === 0) {
        cachedFloat32ArrayMemory0 = new Float32Array(wasm.memory.buffer);
    }
    return cachedFloat32ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint16ArrayMemory0 = null;
function getUint16ArrayMemory0() {
    if (cachedUint16ArrayMemory0 === null || cachedUint16ArrayMemory0.byteLength === 0) {
        cachedUint16ArrayMemory0 = new Uint16Array(wasm.memory.buffer);
    }
    return cachedUint16ArrayMemory0;
}

let cachedUint32ArrayMemory0 = null;
function getUint32ArrayMemory0() {
    if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.byteLength === 0) {
        cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32ArrayMemory0;
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayF32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getFloat32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedFloat32ArrayMemory0 = null;
    cachedUint16ArrayMemory0 = null;
    cachedUint32ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('neuromorphic_adapter_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
