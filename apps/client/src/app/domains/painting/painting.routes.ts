import { Routes } from '@angular/router';
import { askBeforeLeaving } from '../../shared/routing/ask-before-leaving';

export default [
  {
    path: 'painting/recipes/new',
    title: 'New recipe · Greyhoarder',
    loadComponent: async () => (await import('./features/recipe-form/recipe-form-page')).RecipeFormPage,
    canDeactivate: [askBeforeLeaving],
  },
  {
    path: 'painting/recipes/:id/edit',
    title: 'Edit recipe · Greyhoarder',
    loadComponent: async () => (await import('./features/recipe-form/recipe-form-page')).RecipeFormPage,
    canDeactivate: [askBeforeLeaving],
  },
  {
    path: 'painting/recipes/:id',
    title: 'Recipe · Greyhoarder',
    loadComponent: async () => (await import('./features/recipe-detail/recipe-detail-page')).RecipeDetailPage,
  },
  {
    path: 'painting/schemes/new',
    title: 'New scheme · Greyhoarder',
    loadComponent: async () => (await import('./features/scheme-form/scheme-form-page')).SchemeFormPage,
    canDeactivate: [askBeforeLeaving],
  },
  {
    path: 'painting/schemes/:id/edit',
    title: 'Edit scheme · Greyhoarder',
    loadComponent: async () => (await import('./features/scheme-form/scheme-form-page')).SchemeFormPage,
    canDeactivate: [askBeforeLeaving],
  },
  {
    path: 'painting/schemes/:id',
    title: 'Scheme · Greyhoarder',
    loadComponent: async () => (await import('./features/scheme-detail/scheme-detail-page')).SchemeDetailPage,
  },
  {
    path: 'painting',
    title: 'Painting · Greyhoarder',
    loadComponent: async () => (await import('./features/overview/painting-layout')).PaintingLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'recipes' },
      {
        path: 'recipes',
        loadComponent: async () => (await import('./features/recipe-list/recipe-list-page')).RecipeListPage,
      },
      {
        path: 'schemes',
        loadComponent: async () => (await import('./features/scheme-list/scheme-list-page')).SchemeListPage,
      },
    ],
  },
] satisfies Routes;
