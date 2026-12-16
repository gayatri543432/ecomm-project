import 'zone.js/testing';
import { getTestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';

getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting());

import './app/app.component.spec';
import './app/core/services/api-contracts.spec';
import './app/features/seller/add-product.component.spec';
