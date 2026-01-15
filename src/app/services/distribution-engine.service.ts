import {Injectable} from '@angular/core';
import {DistributionType} from '../enums/distribution-type.enum';

@Injectable({
  providedIn: 'root',
})
export class DistributionEngineService {
  public bins: number[] = [];
  public totalSamples = 0;
  private readonly BIN_COUNT = 40;

  constructor() {
    this.reset();
  }

  reset() {
    this.bins = new Array(this.BIN_COUNT).fill(0);
    this.totalSamples = 0;
  }

  generateSample(type: DistributionType) {
    let val: number;

    if (type === DistributionType.Uniform) {
      val = Math.random();
    } else {
      let u = 0, v = 0;

      while(u === 0) {
        u = Math.random();
      }

      while(v === 0) {
        v = Math.random();
      }

      let num = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
      num = num / 10.0 + 0.5;

      if (num > 1 || num < 0) {
        num = Math.random();
      }

      val = num;
    }

    const binIndex = Math.min(Math.floor(val * this.BIN_COUNT), this.BIN_COUNT - 1);
    this.bins[binIndex]++;
    this.totalSamples++;

    return { val, binIndex };
  }

  get maxBinValue(): number {
    return Math.max(...this.bins, 1);
  }
}
