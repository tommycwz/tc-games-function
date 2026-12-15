import { Component, OnInit, inject, isDevMode } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private readonly swUpdate = inject(SwUpdate);

  ngOnInit(): void {
    if (!this.swUpdate.isEnabled) {
      return;
    }

    // A new version has been downloaded and is ready — activate it and
    // reload so the user always sees the latest build with no manual action.
    this.swUpdate.versionUpdates
      .pipe(filter((evt): evt is VersionReadyEvent => evt.type === 'VERSION_READY'))
      .subscribe(() => {
        this.swUpdate.activateUpdate().then(() => document.location.reload());
      });

    // Ask the service worker to check for a new version every 6 hours while
    // the app is open, in case it was left open for a long time.
    setInterval(() => this.swUpdate.checkForUpdate(), 6 * 60 * 60 * 1000);
  }
}
