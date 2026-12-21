import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

/**
 * The address of the configuration of the running application, relative to the base-address of the application.
 *
 * The configuration is loaded at runtime and not compiled into the application, so that one build-result can be used by every
 * installation: the file which is delivered with the application contains the values of an installation without any
 * configuration, and the container-image "WorldExplorer" overwrites it when it starts, with the values of its
 * environment-variables (see the "EntryPoint.sh" of that codeunit).
 */
export const runtimeConfigurationAddress = 'assets/RuntimeConfiguration.json';

/** The configuration of the running application. */
export interface RuntimeConfiguration {
  /** The address of the imprint of the operator of the installation, or null if the installation has no imprint. */
  readonly imprintUrl: string | null;
}

/** Loads the configuration of the running application. */
@Injectable({ providedIn: 'root' })
export class RuntimeConfigurationRepository {

  private readonly httpClient = inject(HttpClient);

  /**
   * Loads the configuration.
   * The observable fails if the file can not be loaded or if it is not a valid configuration, because an installation whose
   * configuration is broken must be noticed by its operator and not silently run with another configuration.
   */
  public loadRuntimeConfiguration(): Observable<RuntimeConfiguration> {
    return this.httpClient.get<unknown>(runtimeConfigurationAddress).pipe(map(toRuntimeConfiguration));
  }
}

/**
 * Checks that the given content of the configuration-file is a valid configuration.
 * @throws Error if it is not; the imprint must be an absolute http- or https-address, because only such an address leads to a
 * website.
 */
export function toRuntimeConfiguration(content: unknown): RuntimeConfiguration {
  if (typeof content !== 'object' || content === null || !('imprintUrl' in content)) {
    throw new Error('The runtime-configuration does not contain the property "imprintUrl".');
  }
  const imprintUrl = content.imprintUrl;
  if (imprintUrl === null) {
    return { imprintUrl };
  }
  if (typeof imprintUrl !== 'string' || !/^https?:\/\/\S+$/.test(imprintUrl)) {
    throw new Error(`The imprint-url of the runtime-configuration is not an absolute http- or https-address: ${JSON.stringify(imprintUrl)}`);
  }
  return { imprintUrl };
}
