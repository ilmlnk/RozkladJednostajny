import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppVisualizer } from './components/app-visualizer/app-visualizer';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AppVisualizer],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('rozklad');
}
