import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AppVisualizer } from './app-visualizer';

describe('AppVisualizer', () => {
  let component: AppVisualizer;
  let fixture: ComponentFixture<AppVisualizer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppVisualizer]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AppVisualizer);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
