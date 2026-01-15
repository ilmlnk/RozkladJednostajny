import { TestBed } from '@angular/core/testing';

import { DistributionEngineService } from './distribution-engine.service';

describe('DistributionEngineService', () => {
  let service: DistributionEngineService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DistributionEngineService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
