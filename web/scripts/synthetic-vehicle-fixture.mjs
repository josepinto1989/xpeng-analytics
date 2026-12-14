import { crc32, deflateRawSync } from "node:zlib";

export function storedZip(files, compressed = false) {
  const locals = [], centrals = [];
  let offset = 0;
  for (const [name, body] of Object.entries(files)) {
    const nameBytes = Buffer.from(name), raw = Buffer.from(body), data = compressed ? deflateRawSync(raw) : raw;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(compressed ? 8 : 0, 8); local.writeUInt32LE(crc32(raw), 14);
    local.writeUInt32LE(data.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(nameBytes.length, 26);
    locals.push(local, nameBytes, data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
    central.writeUInt16LE(compressed ? 8 : 0, 10); central.writeUInt32LE(crc32(raw), 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBytes.length, 28); central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBytes);
    offset += local.length + nameBytes.length + data.length;
  }
  const directory = Buffer.concat(centrals), end = Buffer.alloc(22), count = Object.keys(files).length;
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(count, 8); end.writeUInt16LE(count, 10);
  end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

export function fixture(drivingSpeed = 50, rearRotorTemp = 42, start = 1_797_000_000, options = {}) {
  const operation = ["timer,vmodel,esp_vehspd,esp_vehlongaccel,esp_vehlateralaccel,cdcu_totalodometer,eps_steeringangle,ldcu_accpedalsig,ldcu_brkpedalst,ldcu_currentgearlev"], energy = ["timer,vmodel,bms_battvolt,bms_battcurr,ldcu_chrgpwr,ldcu_bms_soc_disp,bms_batttempmax_gb,bms_batttempmin_gb,ldcu_dstbatdisp_dynamic,ipuf_actrotspd,ipuf_acttorq,ipuf_rotoracttemp,ipur_actrotspd,ipur_acttorq,ipur_rotoracttemp"], status = ["timer,vmodel,ldcu_tpmsprfl,ldcu_tpmsprfr,ldcu_tpmsprrl,ldcu_tpmsprrr,ldcu_driverdoorajarst,rdcu_psngrdoorajarst,ldcu_rldoorajarst,rdcu_rrdoorajarst,ldcu_flwinposstfb,frwinposstfb,ldcu_rlwinposstfb,rrwinposstfb,rdm_tropenersts"];
  for (let second = 0; second <= (options.chargeSeconds ? 280 + options.chargeSeconds : 360); second++) {
    const timer = start + second, driving = second >= 60 && second <= 240, charging = second >= 280;
    const odometer = options.chargeSeconds ? 10000 + Math.max(0, Math.min(second - 60, 180)) * drivingSpeed / 3600 : 10000 + second / 720;
    const soc = options.chargeSeconds ? 51 - Math.min(second, 280) / 280 + Math.max(0, second - 280) * 25 / options.chargeSeconds : 60 + second / 120;
    operation.push(`${timer},${options.model ?? "G6"},${driving ? drivingSpeed : 0},${driving && !options.steady ? (second % 20 < 10 ? .18 : -.16) : 0},${driving ? .08 : 0},${odometer},${driving ? (second % 30) - 15 : 0},${driving ? 28 : 0},${driving && !options.steady && second % 20 >= 10 ? 1 : 0},${driving ? 1 : 4}`);
    energy.push(`${timer},${options.model ?? "G6"},400,${charging ? -(options.chargePowerKw ?? 11) * 25 / 11 : driving ? options.current ?? 20 : 0},${charging ? options.chargePowerKw ?? 11 : 0},${soc},${options.chargeTemp ?? 26 + second / 360},${options.chargeTemp != null ? options.chargeTemp - 2 : 24},330,${driving ? 3800 : 0},${driving ? 65 : 0},40,${driving ? 4200 : 0},${driving ? 80 : 0},${rearRotorTemp}`);
    const trunkState = second < 5 ? 1 : second < 7 ? 2 : second < 9 ? 5 : second < 11 ? 6 : second < 13 ? 9 : 1;
    status.push(`${timer},${options.model ?? "G6"},250,251,249,250,${second < 2 ? 1 : 0},0,0,0,0,0,0,0,${trunkState}`);
  }
  return storedZip({ "driving_operation.csv": operation.join("\n"), "driving_power_energy.csv": energy.join("\n"), "driving_status.csv": status.join("\n") }, options.compressed);
}
